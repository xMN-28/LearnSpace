import asyncio,json
from openai import APIConnectionError,APITimeoutError,AuthenticationError,AsyncOpenAI,RateLimitError
from app.core.config import get_settings

class OpenAIRoadmapProvider:
    async def generate(self,goal:str,preferences:dict)->dict:
        settings=get_settings()
        if not settings.openai_api_key: raise RuntimeError("OPENAI_NOT_CONFIGURED")
        client=AsyncOpenAI(api_key=settings.openai_api_key,max_retries=0,timeout=45)
        schema={"type":"object","additionalProperties":False,"required":["title","description","nodes","edges"],"properties":{"title":{"type":"string"},"description":{"type":"string"},"nodes":{"type":"array","minItems":5,"maxItems":80,"items":{"type":"object","additionalProperties":False,"required":["client_id","title","description","kind","objectives","optional","x","y"],"properties":{"client_id":{"type":"string"},"title":{"type":"string"},"description":{"type":"string"},"kind":{"type":"string","enum":["section","topic","project","milestone","assessment"]},"objectives":{"type":"array","items":{"type":"string"}},"optional":{"type":"boolean"},"x":{"type":"number"},"y":{"type":"number"}}}},"edges":{"type":"array","items":{"type":"object","additionalProperties":False,"required":["source","target"],"properties":{"source":{"type":"string"},"target":{"type":"string"}}}}}}
        for attempt in range(3):
            try:
                response=await client.responses.create(model=settings.openai_model,input=[{"role":"developer","content":"Create a practical prerequisite-ordered learning graph. Include projects, assessments and milestones. Use stable short client ids. Return only the schema."},{"role":"user","content":f"Goal: {goal}\nPreferences: {json.dumps(preferences)}"}],text={"format":{"type":"json_schema","name":"roadmap_graph","strict":True,"schema":schema}},reasoning={"effort":"low"},max_output_tokens=6000)
                return json.loads(response.output_text)
            except (APIConnectionError,APITimeoutError) as exc:
                if attempt==2:raise RuntimeError("OPENAI_CONNECTION_FAILED") from exc
                await asyncio.sleep(1.5*(attempt+1))
            except AuthenticationError as exc:raise RuntimeError("OPENAI_AUTH_FAILED") from exc
            except RateLimitError as exc:
                value=str(exc).lower();code="OPENAI_BILLING_QUOTA" if "insufficient_quota" in value or "billing" in value else "OPENAI_RATE_LIMITED"
                raise RuntimeError(code) from exc
        raise RuntimeError("OPENAI_CONNECTION_FAILED")
