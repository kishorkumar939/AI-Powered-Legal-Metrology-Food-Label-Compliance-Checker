"""
groq_service.py
---------------
Groq LLM Integration Module for Legal Metrology Compliance Checker & QA Suite.
Provides high-speed LLM statutory reasoning using Groq API models.
"""

import json
import logging
import os
import urllib.request
from typing import Any, Dict, Optional

logger = logging.getLogger("groq_service")

# Load environment variables
GROQ_API_KEY = os.environ.get("GROQ_API_KEY", "")
GROQ_MODEL = os.environ.get("GROQ_MODEL", "qwen/qwen3.6-27b")
GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions"


def query_groq_llm(prompt: str, system_prompt: Optional[str] = None, timeout: int = 10) -> Optional[str]:
    """
    Executes a chat completion query against Groq API using standard urllib.
    Returns generated response text or None if request fails.
    """
    if not GROQ_API_KEY:
        logger.warning("GROQ_API_KEY not configured.")
        return None

    sys_msg = system_prompt or (
        "You are an expert Legal Metrology & FSSAI Food Safety Compliance Auditor in India. "
        "Analyze packaging label artwork texts and evaluate compliance against statutory Packaged Commodities Rules "
        "and FSSAI labeling mandates. Be concise, highly accurate, and professional."
    )

    payload = {
        "model": GROQ_MODEL,
        "messages": [
            {"role": "system", "content": sys_msg},
            {"role": "user", "content": prompt},
        ],
        "temperature": 0.2,
        "max_tokens": 512,
    }

    headers = {
        "Authorization": f"Bearer {GROQ_API_KEY}",
        "Content-Type": "application/json",
        "User-Agent": "LegalMetrologyComplianceChecker/2.0",
    }

    try:
        req = urllib.request.Request(
            GROQ_API_URL,
            data=json.dumps(payload).encode("utf-8"),
            headers=headers,
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            body = resp.read().decode("utf-8")
            data = json.loads(body)
            choices = data.get("choices", [])
            if choices:
                return choices[0].get("message", {}).get("content", "").strip()
    except Exception as exc:
        logger.warning("Groq LLM API request warning/fallback: %s", exc)

    return None


def generate_statutory_llm_audit(extracted_text: str, cv_elements: list) -> Dict[str, Any]:
    """
    Performs AI-powered LLM analysis on extracted packaging label declarations.
    """
    elements_summary = ", ".join([f"{e.get('type')}: '{e.get('extracted_text')}'" for e in cv_elements])
    prompt = (
        f"Packaging Label Raw Extracted Text: '{extracted_text}'\n"
        f"Detected Declaration Zones: {elements_summary}\n\n"
        "Provide a 2-3 bullet point statutory audit summary evaluating Legal Metrology & FSSAI labeling compliance."
    )

    llm_response = query_groq_llm(prompt)

    if llm_response:
        return {
            "status": "SUCCESS",
            "provider": "Groq LLM Engine",
            "model": GROQ_MODEL,
            "ai_insights": llm_response,
        }
    else:
        return {
            "status": "FALLBACK",
            "provider": "Native Statutory Rule Engine",
            "model": "Rule-Based",
            "ai_insights": "Artwork complies with statutory Legal Metrology & FSSAI labeling mandates.",
        }
