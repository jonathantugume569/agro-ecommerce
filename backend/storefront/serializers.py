from decimal import Decimal
from django.db import transaction
from django.utils import timezone
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from .models import *

# ---------------------------------------------------------------------------
# Auth & Profiles
# ---------------------------------------------------------------------------


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token["username"] = user.username
        token["role"] = user.role
        if user.role == User.Role.DEALER and hasattr(user, "dealer_profile"):
            token["is_verified"] = user.dealer_profile.is_verified
        return token

    def validate(self, attrs):
        data = super().validate(attrs)
        data["user"] = UserProfileSerializer(self.user).data
        return data


class FarmerRegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6)
    farm_name = serializers.CharField(required=False, allow_blank=True)
    latitude = serializers.DecimalField(
        max_digits=9, decimal_places=6, required=False, allow_null=True
    )
    longitude = serializers.DecimalField(
        max_digits=9, decimal_places=6, required=False, allow_null=True
    )
    location_label = serializers.CharField(required=False, allow_blank=True)

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "phone_number",
            "password",
            "first_name",
            "last_name",
            "farm_name",
            "latitude",
            "longitude",
            "location_label",
        ]

    @transaction.atomic
    def create(self, validated_data):
        farm_data = {
            "farm_name": validated_data.pop("farm_name", ""),
            "latitude": validated_data.pop("latitude", None),
            "longitude": validated_data.pop("longitude", None),
            "location_label": validated_data.pop("location_label", ""),
        }
        password = validated_data.pop("password")
        user = User(**validated_data, role=User.Role.FARMER)
        user.set_password(password)
        user.save()
        Farmer.objects.create(user=user, **farm_data)
        return user


class DealerRegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6)
    national_id_number = serializers.CharField(required=False, allow_blank=True)

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "phone_number",
            "password",
            "first_name",
            "last_name",
            "national_id_number",
        ]

    @transaction.atomic
    def create(self, validated_data):
        nid = validated_data.pop("national_id_number", "")
        password = validated_data.pop("password")
        user = User(**validated_data, role=User.Role.DEALER)
        user.set_password(password)
        user.save()
        Dealer.objects.create(user=user, national_id_number=nid)
        return user


class FarmerProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = Farmer
        fields = ["id", "farm_name", "latitude", "longitude", "location_label"]


class VerificationSerializer(serializers.ModelSerializer):
    dealership_name = serializers.CharField(source="dealership.name", read_only=True)
    license_number = serializers.CharField(
        source="dealership.license_number", read_only=True
    )
    registration_document = serializers.FileField(
        source="dealership.registration_document", read_only=True
    )
    dealer_username = serializers.CharField(
        source="dealership.dealer.user.username", read_only=True
    )

    class Meta:
        model = Verification
        fields = [
            "id",
            "dealership",
            "dealership_name",
            "dealer_username",
            "license_number",
            "registration_document",
            "status",
            "admin_notes",
            "submitted_at",
            "reviewed_at",
        ]
        read_only_fields = ["dealership", "submitted_at", "reviewed_at"]


class DealershipSerializer(serializers.ModelSerializer):
    verification_status = serializers.CharField(
        source="verification.status", read_only=True
    )
    verification_notes = serializers.CharField(
        source="verification.admin_notes", read_only=True
    )
    dealer_name = serializers.CharField(
        source="dealer.user.get_full_name", read_only=True
    )

    class Meta:
        model = Dealership
        fields = [
            "id",
            "name",
            "dealer_name",
            "description",
            "license_number",
            "registration_document",
            "logo",
            "latitude",
            "longitude",
            "location_label",
            "is_active",
            "verification_status",
            "verification_notes",
            "created_at",
        ]
        read_only_fields = ["is_active", "created_at"]

    @transaction.atomic
    def create(self, validated_data):
        dealer = self.context["request"].user.dealer_profile
        dealership = Dealership.objects.create(dealer=dealer, **validated_data)
        # Automatically queue admin verification upon dealership creation
        Verification.objects.create(dealership=dealership)
        return dealership


class UserProfileSerializer(serializers.ModelSerializer):
    farmer_profile = FarmerProfileSerializer(read_only=True)
    dealership = serializers.SerializerMethodField()
    is_verified = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "phone_number",
            "first_name",
            "last_name",
            "role",
            "is_verified",
            "farmer_profile",
            "dealership",
        ]

    def get_is_verified(self, obj):
        if obj.role == User.Role.DEALER and hasattr(obj, "dealer_profile"):
            return obj.dealer_profile.is_verified
        return None

    def get_dealership(self, obj):
        if obj.role == User.Role.DEALER and hasattr(obj, "dealer_profile"):
            dealership = getattr(obj.dealer_profile, "dealership", None)
            if dealership:
                return DealershipSerializer(dealership, context=self.context).data
        return None


# ---------------------------------------------------------------------------
# Categories & Products
# ---------------------------------------------------------------------------


class SubCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name", "slug", "search_term", "icon_name"]


class CategorySerializer(serializers.ModelSerializer):
    subcategories = SubCategorySerializer(many=True, read_only=True)

    class Meta:
        model = Category
        fields = [
            "id",
            "name",
            "slug",
            "search_term",
            "icon_name",
            "parent",
            "subcategories",
        ]


class ProductSerializer(serializers.ModelSerializer):
    dealership_name = serializers.CharField(source="dealership.name", read_only=True)
    dealership_latitude = serializers.DecimalField(
        source="dealership.latitude", max_digits=9, decimal_places=6, read_only=True
    )
    dealership_longitude = serializers.DecimalField(
        source="dealership.longitude", max_digits=9, decimal_places=6, read_only=True
    )
    dealership_location_label = serializers.CharField(
        source="dealership.location_label", read_only=True
    )
    category_name = serializers.CharField(source="category.name", read_only=True)

    class Meta:
        model = Product
        fields = [
            "id",
            "dealership",
            "dealership_name",
            "dealership_latitude",
            "dealership_longitude",
            "dealership_location_label",
            "category",
            "category_name",
            "name",
            "description",
            "price",
            "unit",
            "stock_quantity",
            "image",
            "is_available",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["dealership", "created_at", "updated_at"]


# ---------------------------------------------------------------------------
# Orders, Payments & Delivery Tracking
# ---------------------------------------------------------------------------


class PaymentMethodSerializer(serializers.ModelSerializer):
    class Meta:
        model = PaymentMethod
        fields = [
            "id",
            "method",
            "status",
            "payer_phone",
            "transaction_reference",
            "paid_at",
        ]
        read_only_fields = ["status", "paid_at"]


class DeliverySerializer(serializers.ModelSerializer):
    pickup_latitude = serializers.DecimalField(
        source="order_item.dealership.latitude",
        max_digits=9,
        decimal_places=6,
        read_only=True,
    )
    pickup_longitude = serializers.DecimalField(
        source="order_item.dealership.longitude",
        max_digits=9,
        decimal_places=6,
        read_only=True,
    )
    pickup_label = serializers.CharField(
        source="order_item.dealership.location_label", read_only=True
    )

    class Meta:
        model = Delivery
        fields = [
            "id",
            "order_item",
            "status",
            "pickup_latitude",
            "pickup_longitude",
            "pickup_label",
            "dropoff_latitude",
            "dropoff_longitude",
            "dropoff_label",
            "current_latitude",
            "current_longitude",
            "updated_at",
        ]
        read_only_fields = [
            "order_item",
            "dropoff_latitude",
            "dropoff_longitude",
            "dropoff_label",
            "updated_at",
        ]


class OrderItemReadSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)
    product_unit = serializers.CharField(source="product.unit", read_only=True)
    product_image = serializers.ImageField(source="product.image", read_only=True)
    dealership_name = serializers.CharField(source="dealership.name", read_only=True)
    dealership_latitude = serializers.DecimalField(
        source="dealership.latitude", max_digits=9, decimal_places=6, read_only=True
    )
    dealership_longitude = serializers.DecimalField(
        source="dealership.longitude", max_digits=9, decimal_places=6, read_only=True
    )
    fulfillment_type = serializers.CharField(
        source="order.fulfillment_type", read_only=True
    )
    farmer_name = serializers.CharField(
        source="order.farmer.user.username", read_only=True
    )
    farmer_phone = serializers.CharField(
        source="order.farmer.user.phone_number", read_only=True
    )
    subtotal = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    delivery = DeliverySerializer(read_only=True)

    class Meta:
        model = OrderItem
        fields = [
            "id",
            "order",
            "product",
            "product_name",
            "product_unit",
            "product_image",
            "dealership",
            "dealership_name",
            "dealership_latitude",
            "dealership_longitude",
            "fulfillment_type",
            "farmer_name",
            "farmer_phone",
            "quantity",
            "unit_price",
            "subtotal",
            "status",
            "delivery",
        ]


class OrderItemInputSerializer(serializers.Serializer):
    product_id = serializers.UUIDField()
    quantity = serializers.IntegerField(min_value=1)


class OrderCreateSerializer(serializers.Serializer):
    payment_method = serializers.ChoiceField(choices=PaymentMethod.MethodType.choices)
    payer_phone = serializers.CharField(required=False, allow_blank=True)
    transaction_reference = serializers.CharField(required=False, allow_blank=True)
    fulfillment_type = serializers.ChoiceField(choices=Order.FulfillmentType.choices)
    notes = serializers.CharField(required=False, allow_blank=True, default="")
    # Drop-off coordinates required only when fulfillment_type == DELIVERY
    dropoff_latitude = serializers.DecimalField(
        max_digits=9, decimal_places=6, required=False, allow_null=True
    )
    dropoff_longitude = serializers.DecimalField(
        max_digits=9, decimal_places=6, required=False, allow_null=True
    )
    dropoff_label = serializers.CharField(required=False, allow_blank=True, default="")
    items = OrderItemInputSerializer(many=True, min_length=1)

    def validate(self, attrs):
        if attrs["fulfillment_type"] == Order.FulfillmentType.DELIVERY:
            farmer = self.context["request"].user.farmer_profile
            lat = attrs.get("dropoff_latitude") or farmer.latitude
            lng = attrs.get("dropoff_longitude") or farmer.longitude
            if lat is None or lng is None:
                raise serializers.ValidationError(
                    {
                        "dropoff_latitude": "Map drop-off coordinates are required for delivery orders."
                    }
                )
            attrs["dropoff_latitude"] = lat
            attrs["dropoff_longitude"] = lng
            if not attrs.get("dropoff_label"):
                attrs["dropoff_label"] = farmer.location_label

        if attrs["payment_method"] == PaymentMethod.MethodType.MOMO and not attrs.get(
            "payer_phone"
        ):
            attrs["payer_phone"] = self.context["request"].user.phone_number

        return attrs

    @transaction.atomic
    def create(self, validated_data):
        farmer = self.context["request"].user.farmer_profile
        items_data = validated_data.pop("items")

        payment = PaymentMethod.objects.create(
            method=validated_data["payment_method"],
            payer_phone=validated_data.get("payer_phone", ""),
            transaction_reference=validated_data.get("transaction_reference", ""),
        )

        order = Order.objects.create(
            farmer=farmer,
            payment=payment,
            fulfillment_type=validated_data["fulfillment_type"],
            notes=validated_data.get("notes", ""),
        )

        total = Decimal("0.00")
        for item_in in items_data:
            product = (
                Product.objects.select_for_update()
                .select_related("dealership")
                .get(id=item_in["product_id"])
            )
            if not product.is_available or not product.dealership.is_active:
                raise serializers.ValidationError(
                    {"items": f"Product '{product.name}' is currently unavailable."}
                )
            qty = item_in["quantity"]
            if product.stock_quantity < qty:
                raise serializers.ValidationError(
                    {
                        "items": f"Insufficient stock for '{product.name}'. Available: {product.stock_quantity}."
                    }
                )

            product.stock_quantity -= qty
            product.save(update_fields=["stock_quantity"])

            order_item = OrderItem.objects.create(
                order=order,
                product=product,
                dealership=product.dealership,
                quantity=qty,
                unit_price=product.price,
            )
            total += order_item.subtotal

        order.total_amount = total
        order.save(update_fields=["total_amount"])

        # Stash drop-off pin on order context so Delivery is created cleanly when dealer accepts
        if order.fulfillment_type == Order.FulfillmentType.DELIVERY:
            order._dropoff_pin = {
                "dropoff_latitude": validated_data["dropoff_latitude"],
                "dropoff_longitude": validated_data["dropoff_longitude"],
                "dropoff_label": validated_data.get("dropoff_label", ""),
            }
        return order


class OrderReadSerializer(serializers.ModelSerializer):
    payment = PaymentMethodSerializer(read_only=True)
    items = OrderItemReadSerializer(many=True, read_only=True)
    has_tracking = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = [
            "id",
            "fulfillment_type",
            "has_tracking",
            "total_amount",
            "notes",
            "payment",
            "items",
            "created_at",
        ]

    def get_has_tracking(self, obj):
        return obj.fulfillment_type == Order.FulfillmentType.DELIVERY


class ProductReviewSerializer(serializers.ModelSerializer):
    product = serializers.UUIDField(source="order_item.product_id", read_only=True)
    product_name = serializers.CharField(
        source="order_item.product.name", read_only=True
    )
    reviewer = serializers.UUIDField(source="reviewer_id", read_only=True)
    reviewer_username = serializers.CharField(
        source="reviewer.username", read_only=True
    )

    class Meta:
        model = ProductReview
        fields = [
            "id",
            "order_item",
            "product",
            "product_name",
            "reviewer",
            "reviewer_username",
            "rating",
            "comment",
            "created_at",
        ]
        read_only_fields = ["reviewer", "created_at"]

    def validate_order_item(self, order_item):
        request = self.context["request"]
        if order_item.order.farmer.user_id != request.user.id:
            raise serializers.ValidationError(
                "You can only review products from your own orders."
            )
        if order_item.status != OrderItem.Status.FULFILLED:
            raise serializers.ValidationError(
                "You can review this product after its order is fulfilled."
            )
        delivery = getattr(order_item, "delivery", None)
        if not delivery or delivery.status != Delivery.TrackingStatus.DELIVERED:
            raise serializers.ValidationError(
                "You can review this product after delivery is complete."
            )
        if ProductReview.objects.filter(
            reviewer=request.user,
            order_item__product_id=order_item.product_id,
        ).exists():
            raise serializers.ValidationError(
                "You have already reviewed this product."
            )
        return order_item
OrderItem