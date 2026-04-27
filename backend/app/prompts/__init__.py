import json
from pathlib import Path

_PROMPTS_DIR = Path(__file__).parent


def _load(filename: str) -> str:
    path = _PROMPTS_DIR / filename
    if path.exists():
        return path.read_text(encoding="utf-8")
    return ""


def build_system_prompt(case_id: str, current_step: int, parameters: dict) -> str:
    base = _load("base.txt")
    case_prompt = _load(f"{case_id}.txt")
    param_str = json.dumps(parameters, indent=2, ensure_ascii=False)

    return f"""{base}

--- CURRENT CASE ---
{case_prompt}

--- STUDENT STATE ---
Current step: {current_step}
Current parameters:
{param_str}
"""
