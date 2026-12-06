from decimal import Decimal

from rest_framework import serializers

from .models import Order, OrderItem, PaymentMethod


class OrderItemSerializer(serializers.ModelSerializer):
    subtotal = serializers.DecimalField(max_digits=14, decimal_places=2, read_only=True)

    class Meta:
        model = OrderItem
        fields = ["id", "listing", "product_name", "quantity", "unit_price", "subtotal"]
        read_only_fields = fields


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    farmer_name = serializers.SerializerMethodField()
    dealer_name = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = [
            "id", "status", "farmer", "farmer_name", "dealer", "dealer_name",
            "total_amount", "delivery_address", "delivery_latitude",
            "delivery_longitude", "payment_method", "notes", "items",
            "created_at", "updated_at",
        ]
        read_only_fields = fields

    def get_farmer_name(self, obj):
        return obj.farmer.get_full_name() or obj.farmer.username

    def get_dealer_name(self, obj):
        profile = getattr(obj.dealer, "dealer_profile", None)
        return profile.business_name if profile else obj.dealer.username


class PlaceOrderLineSerializer(serializers.Serializer):
    listing = serializers.IntegerField()
    quantity = serializers.IntegerField(min_value=1)


class PlaceOrderSerializer(serializers.Serializer):
    items = PlaceOrderLineSerializer(many=True, allow_empty=False)
    delivery_address = serializers.CharField(max_length=255)
    delivery_latitude = serializers.DecimalField(
        max_digits=9, decimal_places=6, min_value=Decimal("-90"),
        max_value=Decimal("90"), required=False, allow_null=True, default=None,
    )
    delivery_longitude = serializers.DecimalField(
        max_digits=9, decimal_places=6, min_value=Decimal("-180"),
        max_value=Decimal("180"), required=False, allow_null=True, default=None,
    )
    payment_method = serializers.ChoiceField(
        choices=PaymentMethod.choices, required=False, default=PaymentMethod.CASH
    )
    notes = serializers.CharField(required=False, allow_blank=True, default="")
    # Optional: the total the farmer saw. Lets the backend catch price changes.
    expected_total = serializers.DecimalField(
        max_digits=14, decimal_places=2, required=False, allow_null=True, default=None
    )

    def validate(self, attrs):
        if (attrs["delivery_latitude"] is None) != (attrs["delivery_longitude"] is None):
            raise serializers.ValidationError(
                "Both delivery coordinates must be provided together."
            )
        return attrs
