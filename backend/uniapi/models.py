import uuid

from django.core.exceptions import ValidationError
from django.db import models

KNOWLEDGE_REQUIRED_KEYS = ("title", "facts", "faq")


class Conversation(models.Model):
    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False,
    )
    title = models.CharField(
        max_length=255,
        blank=True,
        default="",
    )
    summary = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at"]

    def __str__(self) -> str:
        return self.title or str(self.id)


class Message(models.Model):
    class Role(models.TextChoices):
        USER = "user", "User"
        ASSISTANT = "assistant", "Assistant"
        SYSTEM = "system", "System"

    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False,
    )
    conversation = models.ForeignKey(
        Conversation,
        on_delete=models.CASCADE,
        related_name="messages",
    )
    role = models.CharField(
        max_length=20,
        choices=Role.choices,
    )
    content = models.TextField()
    prompt_tokens = models.PositiveIntegerField(default=0)
    completion_tokens = models.PositiveIntegerField(default=0)
    intent = models.CharField(
        max_length=50,
        blank=True,
        default="",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at", "id"]
        indexes = [
            models.Index(
                fields=["conversation", "created_at"],
                name="msg_conv_time_idx",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.role}: {self.content[:50]}"


class KnowledgeDocument(models.Model):
    domain = models.CharField(max_length=50, unique=True)
    content = models.JSONField(default=dict)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["domain"]

    def clean(self) -> None:
        super().clean()
        # Local import keeps models free of service imports at module load.
        from .services.classifier import INTENT_DATA_MAP

        if self.domain not in INTENT_DATA_MAP:
            raise ValidationError({"domain": "Unknown knowledge domain."})
        if not isinstance(self.content, dict):
            raise ValidationError(
                {"content": "Knowledge content must be a JSON object."}
            )
        missing = [
            key for key in KNOWLEDGE_REQUIRED_KEYS if key not in self.content
        ]
        if missing:
            raise ValidationError(
                {"content": f"Missing required keys: {', '.join(missing)}."}
            )
        for key in ("facts", "faq"):
            if not isinstance(self.content[key], list):
                raise ValidationError({"content": f"'{key}' must be a list."})

    def __str__(self) -> str:
        return str(self.domain)
