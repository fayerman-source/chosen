"""Minimal Gemini REST client (standard library only).

Reads GEMINI_API_KEY and optional GEMINI_MODEL from the environment.
The key is sent in the x-goog-api-key header, never in the URL.
"""
import json
import os
import random
import time
import urllib.error
import urllib.request

API_BASE = "https://generativelanguage.googleapis.com/v1beta"
DEFAULT_MODEL = "gemini-2.5-flash"


class GeminiError(RuntimeError):
    pass


def model_name():
    return os.environ.get("GEMINI_MODEL", DEFAULT_MODEL)


ENV_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env.local")


def _load_env_file():
    """Read KEY=value lines from arena/.env.local (git-ignored) into the environment, without overriding."""
    if not os.path.exists(ENV_FILE):
        return
    with open(ENV_FILE, encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))


_load_env_file()


def _api_key():
    key = os.environ.get("GEMINI_API_KEY")
    if not key:
        raise GeminiError("GEMINI_API_KEY is not set. Put GEMINI_API_KEY=... in arena/.env.local "
                          "(git-ignored) or set it as an environment variable. Never commit it.")
    return key


def _post(path, body, timeout=90, retries=4):
    url = f"{API_BASE}/{path}"
    data = json.dumps(body).encode("utf-8")
    last = None
    for attempt in range(retries + 1):
        req = urllib.request.Request(url, data=data, method="POST", headers={
            "Content-Type": "application/json",
            "x-goog-api-key": _api_key(),
        })
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            detail = e.read().decode("utf-8", "replace")[:500]
            last = GeminiError(f"HTTP {e.code}: {detail}")
            if e.code in (429, 500, 502, 503, 504) and attempt < retries:
                time.sleep(min(30, 2 ** attempt + random.random()))
                continue
            raise last
        except (urllib.error.URLError, TimeoutError) as e:
            last = GeminiError(f"network error: {e}")
            if attempt < retries:
                time.sleep(min(30, 2 ** attempt + random.random()))
                continue
            raise last
    raise last


def generate(contents, system=None, tools=None, temperature=None):
    """One generateContent call. Returns the raw response dict."""
    body = {"contents": contents}
    if system:
        body["systemInstruction"] = {"parts": [{"text": system}]}
    if tools:
        body["tools"] = tools
    if temperature is not None:
        body["generationConfig"] = {"temperature": temperature}
    return _post(f"models/{model_name()}:generateContent", body)


def first_content(resp):
    cands = resp.get("candidates") or []
    if not cands:
        raise GeminiError(f"no candidates: {json.dumps(resp)[:300]}")
    return cands[0].get("content") or {"role": "model", "parts": []}


def text_of(content):
    return "".join(p.get("text", "") for p in content.get("parts", []))


def function_calls(content):
    return [p["functionCall"] for p in content.get("parts", []) if "functionCall" in p]


def list_models():
    req = urllib.request.Request(f"{API_BASE}/models?pageSize=200", headers={"x-goog-api-key": _api_key()})
    with urllib.request.urlopen(req, timeout=30) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    return [m["name"] for m in data.get("models", [])
            if "generateContent" in m.get("supportedGenerationMethods", [])]
