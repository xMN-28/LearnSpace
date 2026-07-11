from types import SimpleNamespace
import pytest
import app.providers.resources as resource_module
from app.providers.resources import ResourceDiscovery,duration_fit,iso_seconds,query_set

def candidate(id,title,views=100_000,subs=50_000,duration=1800,thumbnail=True,captioned=True):
    return {"id":id,"title":title,"description":"practical Python async project explained step by step","channel":"Teacher","duration_seconds":duration,"views":views,"likes":max(1,views//30),"channel_subscribers":subs,"thumbnail":"https://img.example/x.jpg" if thumbnail else None,"thumbnail_width":1280 if thumbnail else 0,"thumbnail_height":720 if thumbnail else 0,"embeddable":True,"captioned":captioned,"published_at":"2025-01-01T00:00:00Z"}

def test_iso_duration_and_adaptive_fit():
    assert iso_seconds("PT1H20M5S")==4805
    assert duration_fit(20*60,2)>duration_fit(5*3600,2)
    assert duration_fit(8*3600,8)==0

def test_queries_include_context():
    queries=query_set("Async Python",["Build an API"],"intermediate","Backend roadmap")
    assert len(queries)==3
    assert any("Build an API" in query for query in queries)

def test_rejects_short_form_and_over_seven_hours():
    ranked=ResourceDiscovery().rank("Python async",["Build an API"],[candidate("short","Python async tutorial",duration=60),candidate("long","Python async complete tutorial",duration=8*3600),candidate("good","Python async practical tutorial",duration=2400)],[])
    assert [item["metadata_json"]["id"] for item in ranked]==["good"]

def test_relevance_beats_unrelated_popularity():
    unrelated=candidate("viral","Become a millionaire with JavaScript",views=50_000_000,subs=5_000_000)
    relevant=candidate("focused","Python async programming practical tutorial",views=30_000,subs=20_000)
    ranked=ResourceDiscovery().rank("Python async programming",["Build an async API"],[unrelated,relevant],[])
    assert ranked[0]["metadata_json"]["id"]=="focused"

def test_feedback_penalizes_future_results():
    base=ResourceDiscovery().rank("Python async",[],[candidate("a","Python async tutorial")],[])[0]["score"]
    penalized=ResourceDiscovery().rank("Python async",[],[candidate("a","Python async tutorial")],["poor_production"])[0]["score"]
    assert penalized<base

def test_missing_publication_date_is_safe():
    item=candidate("a","Python async practical tutorial");item["published_at"]=None
    assert ResourceDiscovery().rank("Python async",[],[item],[])

@pytest.mark.asyncio
async def test_empty_search_has_no_coding_fallback(monkeypatch):
    monkeypatch.setattr(resource_module,"get_settings",lambda:SimpleNamespace(openai_api_key=None,youtube_api_key=None,youtube_use_data_api=False))
    discovery=ResourceDiscovery();monkeypatch.setattr(discovery,"_search_without_api_key",lambda query,limit=15:[])
    assert await discovery.discover("watercolor portrait painting",["mix skin tones"])==[]

@pytest.mark.asyncio
async def test_rephrases_when_first_search_is_empty(monkeypatch):
    monkeypatch.setattr(resource_module,"get_settings",lambda:SimpleNamespace(openai_api_key=None,youtube_api_key=None,youtube_use_data_api=False))
    discovery=ResourceDiscovery();calls=[]
    def search(query,limit=15):
        calls.append(query)
        return [] if len(calls)==1 else [candidate("paint","Watercolor portrait painting skin tones tutorial")]
    monkeypatch.setattr(discovery,"_search_without_api_key",search)
    results=await discovery.discover("watercolor portrait painting",["mix skin tones"])
    assert len(calls)>1
    assert results and results[0]["provider"]=="youtube"
