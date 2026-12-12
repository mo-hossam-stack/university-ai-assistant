import json
from pathlib import Path

from django.db import migrations, models

DATA_DIR = Path(__file__).resolve().parent.parent / "data"


def seed_knowledge_documents(apps, schema_editor):
    KnowledgeDocument = apps.get_model("uniapi", "KnowledgeDocument")
    for path in sorted(DATA_DIR.glob("*.json")):
        with open(path, "r", encoding="utf-8") as f:
            content = json.load(f)
        KnowledgeDocument.objects.create(domain=path.stem, content=content)


def unseed_knowledge_documents(apps, schema_editor):
    KnowledgeDocument = apps.get_model("uniapi", "KnowledgeDocument")
    KnowledgeDocument.objects.all().delete()


class Migration(migrations.Migration):

    dependencies = [
        ("uniapi", "0003_conversation_summary"),
    ]

    operations = [
        migrations.CreateModel(
            name="KnowledgeDocument",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True,
                        primary_key=True,
                        serialize=False,
                        verbose_name="ID",
                    ),
                ),
                ("domain", models.CharField(max_length=50, unique=True)),
                ("content", models.JSONField(default=dict)),
                ("updated_at", models.DateTimeField(auto_now=True)),
            ],
            options={
                "ordering": ["domain"],
            },
        ),
        migrations.RunPython(
            seed_knowledge_documents, unseed_knowledge_documents
        ),
    ]
