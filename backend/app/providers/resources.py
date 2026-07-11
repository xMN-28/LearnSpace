import asyncio,json,math,re
from datetime import datetime,timezone
import httpx
from openai import AsyncOpenAI
from yt_dlp import YoutubeDL
from app.core.config import get_settings

CLICKBAIT={"shocking","insane","secret","you won't believe","millionaire","destroyed","must watch"}
PROMO={"buy my course","limited offer","affiliate link","sponsored by"}
STOP={"the","and","for","with","from","into","your","learn","tutorial","course","guide"}
class DiscoveryError(RuntimeError):pass

def iso_seconds(value:str)->int:
    match=re.fullmatch(r"P(?:([0-9]+)D)?T?(?:([0-9]+)H)?(?:([0-9]+)M)?(?:([0-9]+)S)?",value or "")
    if not match:return 0
    days,hours,minutes,seconds=(int(x or 0) for x in match.groups());return days*86400+hours*3600+minutes*60+seconds
def terms(value:str)->set[str]:return {x for x in re.findall(r"[a-z0-9+#.]+",value.lower()) if len(x)>2 and x not in STOP}
def query_set(topic:str,objectives:list[str]|None=None,level:str="beginner",context:str="")->list[str]:
    objective=" ".join((objectives or [])[:2]);base=f'"{topic}" tutorial'
    return [base,f"{topic} {level} practical tutorial",f"{topic} {objective or context} explained".strip()]
def duration_fit(seconds:int,breadth:int)->float:
    if not seconds:return .45
    upper=7*3600
    if seconds>upper:return 0
    ideal=(12*60,75*60) if breadth<=3 else (25*60,3*3600)
    if ideal[0]<=seconds<=ideal[1]:return 1
    distance=min(abs(seconds-ideal[0]),abs(seconds-ideal[1]));return max(.2,1-distance/(6*3600))

class ResourceDiscovery:
    async def discover(self,topic:str,objectives:list[str]|None=None,level:str="beginner",context:str="",feedback:list[str]|None=None)->list[dict]:
        settings=get_settings();candidates=[];queries=query_set(topic,objectives,level,context)
        if settings.openai_api_key:
            try:queries=await self._ai_search_queries(topic,objectives or [],level,context)
            except Exception:pass
        if settings.youtube_api_key and settings.youtube_use_data_api:
            candidates=await self._youtube_candidates(topic,objectives,level,context,settings.youtube_api_key)
        if not candidates:
            candidates=await asyncio.to_thread(self._search_without_api_key,queries[0],15)
        ranked=self.rank(topic,objectives or [],candidates,feedback or [])
        if len(ranked)<3:
            seen={item.get("id") for item in candidates}
            for query in queries[1:]:
                extra=await asyncio.to_thread(self._search_without_api_key,query,10)
                candidates.extend(item for item in extra if item.get("id") not in seen and not seen.add(item.get("id")))
                ranked=self.rank(topic,objectives or [],candidates,feedback or [])
                if len(ranked)>=5:break
        shortlist=ranked[:5]
        if settings.openai_api_key and shortlist:
            try:shortlist=await self._ai_review(topic,objectives or [],shortlist)
            except Exception:
                for item in shortlist:item["metadata_json"]["ai_review"]="unavailable"
        qualified=[x for x in sorted(shortlist,key=lambda x:x["score"],reverse=True) if x["score"]>=(.46 if x["metadata_json"].get("discovery")=="quota_free_search" else .56)]
        if qualified:
            for index,item in enumerate(qualified[:3]):item["metadata_json"]["primary"]=index==0;item["metadata_json"]["rank"]=index+1
            return qualified[:3]
        return []

    async def _ai_search_queries(self,topic,objectives,level,context)->list[str]:
        settings=get_settings();client=AsyncOpenAI(api_key=settings.openai_api_key)
        schema={"type":"object","additionalProperties":False,"required":["queries"],"properties":{"queries":{"type":"array","minItems":4,"maxItems":6,"items":{"type":"string"}}}}
        prompt=f"Create 5 concise YouTube search queries for finding genuinely useful videos about this learning node. Topic: {topic}. Objectives: {objectives}. Learner level: {level}. Wider goal: {context}. Start precise, then progressively broaden or rephrase. Match the real-world domain; never assume programming or software. Do not include site:youtube.com or quotes."
        response=await client.responses.create(model=settings.openai_model,input=prompt,text={"format":{"type":"json_schema","name":"youtube_queries","strict":True,"schema":schema}},reasoning={"effort":"low"},max_output_tokens=350)
        values=[str(x).strip() for x in json.loads(response.output_text)["queries"] if str(x).strip()]
        return values or query_set(topic,objectives,level,context)

    async def _youtube_candidates(self,topic,objectives,level,context,key)->list[dict]:
        ids=[];snippets={}
        async with httpx.AsyncClient(timeout=20) as client:
            for query in query_set(topic,objectives,level,context):
                response=await client.get("https://www.googleapis.com/youtube/v3/search",params={"key":key,"part":"snippet","type":"video","videoEmbeddable":"true","safeSearch":"moderate","relevanceLanguage":"en","maxResults":25,"q":query})
                if response.status_code in {403,429}:raise DiscoveryError("YOUTUBE_QUOTA_EXHAUSTED")
                if response.status_code>=400:raise DiscoveryError("YOUTUBE_PROVIDER_FAILED")
                for item in response.json().get("items",[]):
                    video_id=item.get("id",{}).get("videoId")
                    if video_id and video_id not in ids:ids.append(video_id);snippets[video_id]=item.get("snippet",{})
                if len(ids)>=12:break
            ids=ids[:25]
            if not ids:return []
            videos=(await client.get("https://www.googleapis.com/youtube/v3/videos",params={"key":key,"part":"snippet,contentDetails,statistics,status","id":",".join(ids)})).json().get("items",[])
            channel_ids=list({v.get("snippet",{}).get("channelId") for v in videos if v.get("snippet",{}).get("channelId")})
            channels={x["id"]:x for x in (await client.get("https://www.googleapis.com/youtube/v3/channels",params={"key":key,"part":"snippet,statistics","id":",".join(channel_ids)})).json().get("items",[])}
        result=[]
        for video in videos:
            snippet=video.get("snippet",{});stats=video.get("statistics",{});channel=channels.get(snippet.get("channelId"),{});channel_stats=channel.get("statistics",{});thumbs=snippet.get("thumbnails",{});thumb=thumbs.get("maxres") or thumbs.get("standard") or thumbs.get("high") or {}
            result.append({"id":video["id"],"title":snippet.get("title","").replace("&amp;","&"),"description":snippet.get("description","")[:1800],"channel":snippet.get("channelTitle","YouTube"),"channel_id":snippet.get("channelId"),"duration_seconds":iso_seconds(video.get("contentDetails",{}).get("duration","")),"captioned":video.get("contentDetails",{}).get("caption")=="true","embeddable":video.get("status",{}).get("embeddable",True),"made_for_kids":video.get("status",{}).get("madeForKids",False),"published_at":snippet.get("publishedAt"),"views":int(stats.get("viewCount",0)),"likes":int(stats.get("likeCount",0)),"comments":int(stats.get("commentCount",0)),"channel_subscribers":int(channel_stats.get("subscriberCount",0)),"channel_views":int(channel_stats.get("viewCount",0)),"channel_videos":int(channel_stats.get("videoCount",0)),"thumbnail":thumb.get("url"),"thumbnail_width":thumb.get("width",0),"thumbnail_height":thumb.get("height",0)})
        return result

    def rank(self,topic:str,objectives:list[str],candidates:list[dict],feedback:list[str])->list[dict]:
        wanted=terms(" ".join([topic,*objectives]));breadth=max(1,len(wanted));ranked=[]
        penalties={"too_long":.08,"too_basic":.05,"too_advanced":.05,"outdated":.05,"theoretical":.05,"poor_production":.12,"irrelevant":.18}
        feedback_penalty=sum(penalties.get(x,0) for x in feedback[-5:])
        for item in candidates:
            title=item.get("title","");description=item.get("description","");lower=f"{title} {description}".lower();duration=int(item.get("duration_seconds") or 0)
            rejection=None
            if not item.get("embeddable",True):rejection="not_embeddable"
            elif duration and duration<120:rejection="short_form"
            elif duration>7*3600:rejection="over_seven_hours"
            elif any(x in lower for x in PROMO):rejection="excessive_promotion"
            overlap=len(wanted&terms(lower))/max(1,len(wanted));views=int(item.get("views") or 0);likes=int(item.get("likes") or 0);subs=int(item.get("channel_subscribers") or 0)
            if overlap<.12:rejection=rejection or "low_relevance"
            if rejection:continue
            thumb_score=min(1,(int(item.get("thumbnail_width") or 0)/1280)*.7+(int(item.get("thumbnail_height") or 0)/720)*.3)
            engagement=min(1,math.log10(views+10)/7)*.55+min(1,likes/max(1,views)*35)*.2+min(1,math.log10(subs+10)/7)*.25
            polish=min(1,.38*thumb_score+.34*engagement+.16*(1 if item.get("captioned") else .45)+.12*(0 if any(x in lower for x in CLICKBAIT) else 1))
            relevance=min(1,.72*overlap+.28*(1 if topic.lower() in lower else .5));teaching=min(1,.35*(1 if "project" in lower or "build" in lower else .55)+.35*(1 if "explained" in lower or "complete" in lower else .6)+.3*(1 if item.get("captioned") else .45))
            age=1
            try:age=max(0,(datetime.now(timezone.utc)-datetime.fromisoformat(str(item.get("published_at") or "").replace("Z","+00:00"))).days/365)
            except ValueError:pass
            trust=.7*engagement+.3*max(.25,1-age/10);fit=duration_fit(duration,breadth)
            components={"production":round(polish,3),"relevance":round(relevance,3),"teaching":round(teaching,3),"trust_freshness":round(trust,3),"duration_fit":round(fit,3)}
            score=.35*polish+.30*relevance+.20*teaching+.10*trust+.05*fit-feedback_penalty
            explanation=f"Strongest signals: professional presentation ({polish:.0%}), topic fit ({relevance:.0%}), and teaching structure ({teaching:.0%})."
            ranked.append({"title":title,"url":f"https://www.youtube.com/watch?v={item.get('id')}","provider":"youtube","resource_type":"video","score":round(max(0,min(1,score)),3),"metadata_json":{**item,"component_scores":components,"explanation":explanation,"discovery":item.get("discovery","youtube_api")}})
        return sorted(ranked,key=lambda x:x["score"],reverse=True)

    async def _ai_review(self,topic,objectives,items):
        settings=get_settings();client=AsyncOpenAI(api_key=settings.openai_api_key);content=[{"type":"input_text","text":f"Rank these verified YouTube candidates for professional production, low clickbait risk, teaching structure, and fit for {topic}. Objectives: {objectives}. Never add candidates. Return candidate URL plus scores 0-1 and a concise reason."}]
        for item in items:
            metadata=item["metadata_json"];content.append({"type":"input_text","text":json.dumps({"url":item["url"],"title":item["title"],"channel":metadata.get("channel"),"duration":metadata.get("duration_seconds"),"views":metadata.get("views")})})
            if metadata.get("thumbnail"):content.append({"type":"input_image","image_url":metadata["thumbnail"],"detail":"low"})
        schema={"type":"object","additionalProperties":False,"required":["reviews"],"properties":{"reviews":{"type":"array","items":{"type":"object","additionalProperties":False,"required":["url","production","teaching","clickbait_risk","reason"],"properties":{"url":{"type":"string"},"production":{"type":"number"},"teaching":{"type":"number"},"clickbait_risk":{"type":"number"},"reason":{"type":"string"}}}}}}
        response=await client.responses.create(model=settings.openai_model,input=[{"role":"user","content":content}],text={"format":{"type":"json_schema","name":"video_reviews","strict":True,"schema":schema}},reasoning={"effort":"low"},max_output_tokens=1200);reviews={x["url"]:x for x in json.loads(response.output_text)["reviews"]}
        for item in items:
            review=reviews.get(item["url"])
            if not review:continue
            deterministic=item["score"];ai=max(0,min(1,.55*review["production"]+.35*review["teaching"]-.25*review["clickbait_risk"]));item["score"]=round(.65*deterministic+.35*ai,3);item["metadata_json"]["ai_review"]={"production":review["production"],"teaching":review["teaching"],"clickbait_risk":review["clickbait_risk"],"reason":review["reason"]};item["metadata_json"]["explanation"]=review["reason"]
        return sorted(items,key=lambda x:x["score"],reverse=True)

    def _search_without_api_key(self,query,limit=15):
        try:
            with YoutubeDL({"quiet":True,"no_warnings":True,"extract_flat":True,"skip_download":True,"socket_timeout":12,"playlistend":limit}) as ydl:result=ydl.extract_info(f"ytsearch{limit}:{query}",download=False)
        except Exception:return []
        return [{"id":x.get("id"),"title":x.get("title","") ,"description":x.get("description","") or "","channel":x.get("channel") or x.get("uploader") or "YouTube","duration_seconds":x.get("duration") or 0,"views":x.get("view_count") or 0,"likes":x.get("like_count") or 0,"channel_subscribers":x.get("channel_follower_count") or 0,"thumbnail":x.get("thumbnail") or ((x.get("thumbnails") or [{}])[-1].get("url")),"thumbnail_width":((x.get("thumbnails") or [{}])[-1].get("width") or 1280),"thumbnail_height":((x.get("thumbnails") or [{}])[-1].get("height") or 720),"embeddable":True,"captioned":False,"published_at":None,"discovery":"quota_free_search"} for x in (result or {}).get("entries") or []]
