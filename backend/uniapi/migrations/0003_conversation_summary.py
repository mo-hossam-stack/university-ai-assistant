from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("uniapi", "0002_alter_message_options_remove_message_tokens_used_and_more"),
    ]

    operations = [
        migrations.AddField(
            model_name="conversation",
            name="summary",
            field=models.TextField(blank=True, default=""),
        ),
    ]
