from decimal import Decimal
from django.db import transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, mixins, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework_simplejwt.views import TokenObtainPairView

from .models import *
from .permissions import *
from .serializers import *

# ---------------------------------------------------------------------------
# 1. Authentication & User Profile Views
# ---------------------------------------------------------------------------


class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer


class RegisterFarmerView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = FarmerRegisterSerializer
    permission_classes = [permissions.AllowAny]


class RegisterDealerView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = DealerRegisterSerializer
    permission_classes = [permissions.AllowAny]


class MeView(generics.RetrieveUpdateAPIView):
    serializer_class = UserProfileSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return self.request.user

    @action(detail=False, methods=["patch"], url_path="farmer-location")
    def update_farmer_location(self, request):
        if not hasattr(request.user, "farmer_profile"):
            raise PermissionDenied("Only farmers can update farm location.")
        serializer = FarmerProfileSerializer(
            request.user.farmer_profile, data=request.data, partial=True
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


# ---------------------------------------------------------------------------
# 2. Categories (Public Marketplace + Admin CRUD)
# ---------------------------------------------------------------------------


class CategoryViewSet(viewsets.ModelViewSet):
    serializer_class = CategorySerializer
    pagination_class = None

    def get_queryset(self):
        # Top-level categories include nested subcategories
        if self.action == "list":
            return Category.objects.filter(parent__isnull=True).prefetch_related(
                "subcategories"
            )
        return Category.objects.all()

    def get_permissions(self):
        if self.action in ["create", "update", "partial_update", "destroy"]:
            return [IsAdminRole()]
        return [permissions.AllowAny()]


# ---------------------------------------------------------------------------
# 3. Dealerships (Pre-approval creation with license & docs + Map directory)
# ---------------------------------------------------------------------------


class DealershipViewSet(viewsets.ModelViewSet):
    serializer_class = DealershipSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_queryset(self):
        user = self.request.user
        if user.is_authenticated and (user.role == User.Role.ADMIN or user.is_staff):
            return Dealership.objects.select_related(
                "dealer__user", "verification"
            ).all()
        if user.is_authenticated and user.role == User.Role.DEALER:
            return Dealership.objects.filter(
                Q(is_active=True) | Q(dealer__user=user)
            ).select_related("dealer__user", "verification")
        return Dealership.objects.filter(is_active=True).select_related(
            "dealer__user", "verification"
        )

    def get_permissions(self):
        if self.action == "create":
            return [IsDealer()]
        if self.action in ["update", "partial_update", "destroy", "mine"]:
            return [IsDealer()]
        return [permissions.AllowAny()]

    def perform_create(self, serializer):
        dealer = self.request.user.dealer_profile
        if hasattr(dealer, "dealership"):
            raise ValidationError("You already have a registered dealership.")
        serializer.save()

    def perform_update(self, serializer):
        if serializer.instance.dealer.user != self.request.user:
            raise PermissionDenied("You can only edit your own dealership.")
        serializer.save()

    @action(detail=False, methods=["get"])
    def mine(self, request):
        dealership = getattr(request.user.dealer_profile, "dealership", None)
        if not dealership:
            return Response(
                {"detail": "No dealership created yet."},
                status=status.HTTP_404_NOT_FOUND,
            )
        return Response(self.get_serializer(dealership).data)


# ---------------------------------------------------------------------------
# 4. Admin Verification Workflow
# ---------------------------------------------------------------------------


class VerificationViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    viewsets.GenericViewSet,
):
    serializer_class = VerificationSerializer
    filterset_fields = ["status"]

    def get_queryset(self):
        user = self.request.user
        qs = Verification.objects.select_related(
            "dealership__dealer__user", "reviewed_by__user"
        )
        if user.role == User.Role.ADMIN or user.is_staff:
            return qs.order_by("-submitted_at")
        if user.role == User.Role.DEALER:
            return qs.filter(dealership__dealer__user=user)
        return qs.none()

    def get_permissions(self):
        if self.action in ["approve", "reject"]:
            return [IsAdminRole()]
        return [permissions.IsAuthenticated()]

    def _get_or_create_admin_profile(self, user):
        profile, _ = AdminProfile.objects.get_or_create(user=user)
        return profile

    @action(detail=True, methods=["post"])
    def approve(self, request, pk=None):
        verification = self.get_object()
        verification.status = Verification.Status.APPROVED
        verification.admin_notes = request.data.get(
            "admin_notes", verification.admin_notes
        )
        verification.reviewed_by = self._get_or_create_admin_profile(request.user)
        verification.reviewed_at = timezone.now()
        verification.save()
        return Response(self.get_serializer(verification).data)

    @action(detail=True, methods=["post"])
    def reject(self, request, pk=None):
        verification = self.get_object()
        notes = request.data.get("admin_notes", "").strip()
        if not notes:
            raise ValidationError(
                {"admin_notes": "Please provide a reason for rejection."}
            )
        verification.status = Verification.Status.REJECTED
        verification.admin_notes = notes
        verification.reviewed_by = self._get_or_create_admin_profile(request.user)
        verification.reviewed_at = timezone.now()
        verification.save()
        return Response(self.get_serializer(verification).data)


# ---------------------------------------------------------------------------
# 5. Marketplace Products (With Leaflet Bounding-Box Filtering)
# ---------------------------------------------------------------------------


class ProductViewSet(viewsets.ModelViewSet):
    serializer_class = ProductSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    search_fields = ["name", "description", "category__name", "dealership__name"]
    ordering_fields = ["price", "created_at", "stock_quantity"]

    def get_queryset(self):
        user = self.request.user
        base_qs = Product.objects.select_related(
            "dealership", "category", "category__parent"
        )

        # Dealers viewing their own inventory see unavailable/out-of-stock items too
        if (
            user.is_authenticated
            and user.role == User.Role.DEALER
            and self.request.query_params.get("mine") == "true"
        ):
            qs = base_qs.filter(dealership__dealer__user=user)
        else:
            qs = base_qs.filter(is_available=True, dealership__is_active=True)

        # Category or Parent Category filter (accepts slug or id)
        category_param = self.request.query_params.get("category")
        if category_param:
            if category_param.isdigit():
                qs = qs.filter(
                    Q(category_id=category_param)
                    | Q(category__parent_id=category_param)
                )
            else:
                qs = qs.filter(
                    Q(category__slug=category_param)
                    | Q(category__parent__slug=category_param)
                )

        dealership_id = self.request.query_params.get("dealership")
        if dealership_id:
            qs = qs.filter(dealership_id=dealership_id)

        # Leaflet map viewport bounds filter (?min_lat=...&max_lat=...&min_lng=...&max_lng=...)
        min_lat = self.request.query_params.get("min_lat")
        max_lat = self.request.query_params.get("max_lat")
        min_lng = self.request.query_params.get("min_lng")
        max_lng = self.request.query_params.get("max_lng")
        if all([min_lat, max_lat, min_lng, max_lng]):
            qs = qs.filter(
                dealership__latitude__gte=Decimal(min_lat),
                dealership__latitude__lte=Decimal(max_lat),
                dealership__longitude__gte=Decimal(min_lng),
                dealership__longitude__lte=Decimal(max_lng),
            )

        return qs

    def get_permissions(self):
        if self.action in ["create", "update", "partial_update", "destroy"]:
            return [IsVerifiedDealer()]
        return [permissions.AllowAny()]

    def perform_create(self, serializer):
        serializer.save(dealership=self.request.user.dealer_profile.dealership)

    def perform_update(self, serializer):
        if serializer.instance.dealership.dealer.user != self.request.user:
            raise PermissionDenied(
                "You can only modify your own dealership's products."
            )
        serializer.save()

    def perform_destroy(self, instance):
        if instance.dealership.dealer.user != self.request.user:
            raise PermissionDenied(
                "You can only delete your own dealership's products."
            )
        instance.delete()


# ---------------------------------------------------------------------------
# 6. Farmer Orders & Checkout
# ---------------------------------------------------------------------------


class OrderViewSet(
    mixins.CreateModelMixin,
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    viewsets.GenericViewSet,
):
    permission_classes = [IsFarmer]

    def get_queryset(self):
        return (
            Order.objects.filter(farmer__user=self.request.user)
            .select_related("payment", "farmer__user")
            .prefetch_related("items__product", "items__dealership", "items__delivery")
            .order_by("-created_at")
        )

    def get_serializer_class(self):
        if self.action == "create":
            return OrderCreateSerializer
        return OrderReadSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        order = serializer.save()

        # Store drop-off coordinates on session/cache-free helper or attach to order notes/meta
        # Better: persist dropoff coords on Delivery immediately as PREPARING only when accepted,
        # so we pass dropoff coords via query/payload or store in order.notes if custom pin differs from farm
        dropoff_pin = getattr(order, "_dropoff_pin", None)
        if dropoff_pin:
            request.session[f"order_dropoff_{order.id}"] = {
                "lat": str(dropoff_pin["dropoff_latitude"]),
                "lng": str(dropoff_pin["dropoff_longitude"]),
                "label": dropoff_pin["dropoff_label"],
            }

        read_data = OrderReadSerializer(order, context={"request": request}).data
        if dropoff_pin:
            read_data["dropoff_pin"] = dropoff_pin
        return Response(read_data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"], url_path="confirm-payment")
    def confirm_payment(self, request, pk=None):
        """Provider-agnostic payment confirmation hook (e.g., recording MoMo reference or Cash receipt)."""
        order = self.get_object()
        payment = order.payment
        tx_ref = request.data.get("transaction_reference", "").strip()
        new_status = request.data.get("status", PaymentMethod.PaymentStatus.COMPLETED)

        if new_status not in PaymentMethod.PaymentStatus.values:
            raise ValidationError({"status": "Invalid payment status."})

        if tx_ref:
            payment.transaction_reference = tx_ref
        payment.status = new_status
        if new_status == PaymentMethod.PaymentStatus.COMPLETED and not payment.paid_at:
            payment.paid_at = timezone.now()
        payment.save()
        return Response(PaymentMethodSerializer(payment).data)

    @action(detail=True, methods=["post"])
    @transaction.atomic
    def cancel(self, request, pk=None):
        order = self.get_object()
        pending_items = list(order.items.filter(status=OrderItem.Status.PENDING))
        if not pending_items:
            raise ValidationError("Only orders with pending items can be cancelled.")

        for item in pending_items:
            item.status = OrderItem.Status.REJECTED
            item.save(update_fields=["status"])
            product = Product.objects.select_for_update().get(id=item.product_id)
            product.stock_quantity += item.quantity
            product.save(update_fields=["stock_quantity"])

        return Response(OrderReadSerializer(order, context={"request": request}).data)

# ---------------------------------------------------------------------------
# 7. Dealer Incoming Order Items (Accept / Reject / Fulfill)
# ---------------------------------------------------------------------------


class DealerOrderItemViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    viewsets.GenericViewSet,
):
    serializer_class = OrderItemReadSerializer
    permission_classes = [IsVerifiedDealer]
    filterset_fields = ["status"]

    def get_queryset(self):
        return (
            OrderItem.objects.filter(dealership__dealer__user=self.request.user)
            .select_related(
                "order__farmer__user",
                "order__payment",
                "product",
                "dealership",
                "delivery",
            )
            .order_by("-order__created_at")
        )

    @action(detail=True, methods=["post"])
    @transaction.atomic
    def accept(self, request, pk=None):
        item = self.get_object()
        if item.status != OrderItem.Status.PENDING:
            raise ValidationError(
                f"Cannot accept an item that is already {item.status}."
            )

        item.status = OrderItem.Status.ACCEPTED
        item.save(update_fields=["status"])

        # Only create Delivery tracking if the farmer chose DELIVERY (not PICKUP)
        if item.order.fulfillment_type == Order.FulfillmentType.DELIVERY:
            farmer = item.order.farmer
            lat = request.data.get("dropoff_latitude") or farmer.latitude
            lng = request.data.get("dropoff_longitude") or farmer.longitude
            label = request.data.get("dropoff_label") or farmer.location_label

            if lat is None or lng is None:
                raise ValidationError(
                    "Farmer has no saved farm coordinates; supply dropoff_latitude and dropoff_longitude."
                )

            Delivery.objects.get_or_create(
                order_item=item,
                defaults={
                    "dropoff_latitude": lat,
                    "dropoff_longitude": lng,
                    "dropoff_label": label,
                    "current_latitude": item.dealership.latitude,
                    "current_longitude": item.dealership.longitude,
                },
            )

        return Response(self.get_serializer(item).data)

    @action(detail=True, methods=["post"])
    @transaction.atomic
    def reject(self, request, pk=None):
        item = self.get_object()
        if item.status != OrderItem.Status.PENDING:
            raise ValidationError(
                f"Cannot reject an item that is already {item.status}."
            )

        item.status = OrderItem.Status.REJECTED
        item.save(update_fields=["status"])

        # Restore reserved product stock
        product = Product.objects.select_for_update().get(id=item.product_id)
        product.stock_quantity += item.quantity
        product.save(update_fields=["stock_quantity"])

        return Response(self.get_serializer(item).data)

    @action(detail=True, methods=["post"])
    @transaction.atomic
    def fulfill(self, request, pk=None):
        """Marks item fulfilled (used directly for PICKUP orders or upon delivery completion)."""
        item = self.get_object()
        if item.status != OrderItem.Status.ACCEPTED:
            raise ValidationError("Only ACCEPTED items can be marked as fulfilled.")

        item.status = OrderItem.Status.FULFILLED
        item.save(update_fields=["status"])

        if hasattr(item, "delivery"):
            item.delivery.status = Delivery.TrackingStatus.DELIVERED
            item.delivery.save(update_fields=["status", "updated_at"])

        return Response(self.get_serializer(item).data)


# ---------------------------------------------------------------------------
# 8. Live Delivery Tracking (Leaflet Coordinates + Status)
# ---------------------------------------------------------------------------


class DeliveryViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.UpdateModelMixin,
    viewsets.GenericViewSet,
):
    serializer_class = DeliverySerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        qs = Delivery.objects.select_related(
            "order_item__dealership__dealer__user",
            "order_item__order__farmer__user",
        )
        if user.role == User.Role.DEALER:
            return qs.filter(order_item__dealership__dealer__user=user)
        if user.role == User.Role.FARMER:
            return qs.filter(order_item__order__farmer__user=user)
        if user.role == User.Role.ADMIN or user.is_staff:
            return qs
        return qs.none()

    def perform_update(self, serializer):
        delivery = serializer.instance
        if delivery.order_item.dealership.dealer.user != self.request.user:
            raise PermissionDenied(
                "Only the fulfilling dealership can update delivery status/coordinates."
            )

        updated_delivery = serializer.save()
        if updated_delivery.status == Delivery.TrackingStatus.DELIVERED:
            updated_delivery.order_item.status = OrderItem.Status.FULFILLED
            updated_delivery.order_item.save(update_fields=["status"])


class ProductReviewViewSet(
    mixins.CreateModelMixin,
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    viewsets.GenericViewSet,
):
    serializer_class = ProductReviewSerializer
    queryset = ProductReview.objects.select_related(
        "reviewer", "order_item__product", "order_item__order__farmer__user"
    )

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            return [permissions.AllowAny()]
        return [IsFarmer()]

    def get_queryset(self):
        queryset = super().get_queryset()
        product_id = self.request.query_params.get("product")
        if product_id:
            queryset = queryset.filter(order_item__product_id=product_id)
        return queryset

    def perform_create(self, serializer):
        serializer.save(reviewer=self.request.user)
