import json

import httpx

from taxsetu_agents import grok_client
from taxsetu_agents.claude_llm import ClaudeLlm


def test_grok_adapter_drives_claudellm(monkeypatch):
    seen = {}

    def handler(req):
        seen["body"] = json.loads(req.content)
        seen["auth"] = req.headers["authorization"]
        out = {"amount": "25000", "direction": "paid", "party": "Ravi", "head": "", "date": "", "mode": "cash"}
        return httpx.Response(200, json={"choices": [{"finish_reason": "stop", "message": {"content": json.dumps(out)}}],
                                         "usage": {"prompt_tokens": 7, "completion_tokens": 3}})

    real = httpx.post
    monkeypatch.setattr(grok_client.httpx, "post", lambda url, **kw: httpx.Client(transport=httpx.MockTransport(handler)).post(url, **kw))
    llm = ClaudeLlm(client=grok_client.grok_client("k"), model="m")
    assert llm.extract_entry("paid Ravi 25k cash") == {"amount": "25000", "direction": "paid", "party": "Ravi", "mode": "cash"}
    assert seen["auth"] == "Bearer k" and seen["body"]["response_format"]["json_schema"]["strict"] is True
    assert seen["body"]["messages"][0]["role"] == "system"
    assert real is not None


def test_no_key_no_client(monkeypatch):
    monkeypatch.delenv("XAI_API_KEY", raising=False)
    assert grok_client.grok_client() is None


def test_default_model_follows_the_endpoint(monkeypatch):
    import importlib
    monkeypatch.delenv("TAXSETU_GROK_MODEL", raising=False)
    monkeypatch.setenv("XAI_BASE_URL", "https://api.groq.com/openai/v1")
    assert importlib.reload(grok_client).MODEL == "openai/gpt-oss-120b"
    monkeypatch.setenv("XAI_BASE_URL", "https://api.x.ai/v1")
    assert importlib.reload(grok_client).MODEL == "grok-4"
