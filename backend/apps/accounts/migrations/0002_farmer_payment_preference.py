from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("accounts", "0001_initial"),
    ]

    operations = [
        migrations.AddField(
            model_name="farmerprofile",
            name="preferred_payment_method",
            field=models.CharField(
                blank=True,
                choices=[("cash", "Cash"), ("mobile_money", "Mobile money")],
                default="",
                max_length=20,
            ),
        ),
    ]
