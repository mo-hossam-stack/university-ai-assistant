from __future__ import annotations

import logging
from pathlib import Path

from django.conf import settings

from ..models import Conversation, Message
from .llm import get_groq_client

logger = logging.getLogger(__name__)

# Keep in sync with conversation.MAX_HISTORY_MESSAGES (imported lazily to avoid cycle).
MAX_HISTORY_MESSAGES = 20

SUMMARY_INTERVAL = 20
SUMMARY_MAX_TOKENS = 150

_PROMPT_PATH = Path(__file__).resolve().parents[1] / "prompts" / "summarizer_prompt.md"


def _load_prompt() -> str:
    return _PROMPT_PATH.read_text(encoding="utf-8")


def maybe_summarize(conversation: Conversation) -> None:
    """Fold older messages into conversation.summary. Never raises."""
    try:
        _maybe_summarize(conversation)
    except Exception:  # noqa: BLE001 - summarization must never break chat
        logger.warning("summary failed conversation_id=%s", conversation.id)


def _maybe_summarize(conversation: Conversation) -> None:
    total = Message.objects.filter(conversation=conversation).count()
    outside = total - MAX_HISTORY_MESSAGES
    if outside < SUMMARY_INTERVAL or outside % SUMMARY_INTERVAL != 0:
        return

    # oldest messages outside the recent window
    old = list(
        Message.objects.filter(conversation=conversation)
        .order_by("created_at", "id")[:outside]
        .values_list("role", "content")
    )
    if not old:
        return

    lines = [f"{role}: {content}" for role, content in old]
    prompt = _load_prompt().format(
        previous_summary=conversation.summary or "(none)",
        messages="\n".join(lines),
    )

    model = settings.GROQ_MODEL
    if not model:
        logger.warning("summary skipped: GROQ_MODEL not configured")
        return

    response = get_groq_client().chat.completions.create(
        model=model,
        messages=[{"role": "user", "content": prompt}],
        temperature=0,
        max_tokens=SUMMARY_MAX_TOKENS,
    )
    summary = (response.choices[0].message.content or "").strip()
    if not summary:
        return

    conversation.summary = summary
    conversation.save(update_fields=["summary"])
    logger.info(
        "summary updated conversation_id=%s outside_messages=%d",
        conversation.id,
        outside,
    )
