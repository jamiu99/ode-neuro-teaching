import os

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from openai import OpenAI

from ..prompts import build_system_prompt

router = APIRouter()


def _get_client() -> OpenAI:
    api_key = os.getenv("MOONSHOT_API_KEY")
    if not api_key:
        raise HTTPException(
            status_code=503,
            detail="AI 服务未配置：请在 backend/.env 中设置 MOONSHOT_API_KEY",
        )
    base_url = os.getenv("MOONSHOT_BASE_URL", "https://api.moonshot.cn/v1")
    return OpenAI(api_key=api_key, base_url=base_url)


class ChatMessage(BaseModel):
    role: str  # "user" or "assistant"
    content: str


class CaseContext(BaseModel):
    case_id: str
    current_step: int = 0
    parameters: dict = {}


class ChatRequest(BaseModel):
    messages: list[ChatMessage]
    context: CaseContext


class ChatResponse(BaseModel):
    reply: str


@router.post("/chat", response_model=ChatResponse)
async def chat(req: ChatRequest):
    client = _get_client()
    model = os.getenv("MOONSHOT_MODEL", "moonshot-v1-32k")
    max_tokens = int(os.getenv("MOONSHOT_MAX_TOKENS", "512"))

    system_prompt = build_system_prompt(
        case_id=req.context.case_id,
        current_step=req.context.current_step,
        parameters=req.context.parameters,
    )

    messages = [{"role": "system", "content": system_prompt}]
    messages += [{"role": m.role, "content": m.content} for m in req.messages]

    response = client.chat.completions.create(
        model=model,
        max_tokens=max_tokens,
        messages=messages,
    )

    reply = response.choices[0].message.content or ""
    return ChatResponse(reply=reply)
