import uuid
from django.conf import settings
from django.contrib.auth.models import AbstractUser
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.utils.text import slugify


class User(AbstractUser):
    class Role(models.TextChoices):
        FARMER = "FARMER", "Farmer"
        DEALER = "DEALER", "Dealer"
        ADMIN = "ADMIN", "Admin"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    role = models.CharField(max_length=10, choices=Role.choices, default=Role.FARMER)
    phone_number = models.CharField(max_length=20, unique=True)

    def __str__(self):
        return f"{self.username} ({self.role})"


class Farmer(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="farmer_profile",
    )
    farm_name = models.CharField(max_length=150, blank=True)
    # Leaflet [lat, lng] coordinates
    latitude = models.DecimalField(
        max_digits=9, decimal_places=6, null=True, blank=True
    )
    longitude = models.DecimalField(
        max_digits=9, decimal_places=6, null=True, blank=True
    )
    location_label = models.CharField(
        max_length=255,
        blank=True,
        help_text="Optional pin label or reverse-geocoded area",
    )

    def __str__(self):
        return self.farm_name or self.user.username


class Dealer(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="dealer_profile",
    )
    national_id_number = models.CharField(max_length=50, blank=True)
    is_verified = models.BooleanField(default=False)

    def __str__(self):
        return f"Dealer: {self.user.username}"


class AdminProfile(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="admin_profile"
    )
    department = models.CharField(max_length=100, default="Operations")

    def __str__(self):
        return f"Admin: {self.user.username}"


class Dealership(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    dealer = models.OneToOneField(
        Dealer, on_delete=models.CASCADE, related_name="dealership"
    )
    name = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    license_number = models.CharField(max_length=100, unique=True)
    registration_document = models.FileField(upload_to="dealerships/docs/")
    logo = models.ImageField(upload_to="dealerships/logos/", null=True, blank=True)

    # Primary map location for Leaflet
    latitude = models.DecimalField(max_digits=9, decimal_places=6)
    longitude = models.DecimalField(max_digits=9, decimal_places=6)
    location_label = models.CharField(max_length=255, blank=True)

    is_active = models.BooleanField(
        default=False, help_text="Enabled automatically upon admin verification"
    )
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name


class Verification(models.Model):
    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending Review"
        APPROVED = "APPROVED", "Approved"
        REJECTED = "REJECTED", "Rejected"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    dealership = models.OneToOneField(
        Dealership, on_delete=models.CASCADE, related_name="verification"
    )
    reviewed_by = models.ForeignKey(
        AdminProfile,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="reviewed_verifications",
    )
    status = models.CharField(
        max_length=15, choices=Status.choices, default=Status.PENDING
    )
    admin_notes = models.TextField(blank=True)
    submitted_at = models.DateTimeField(auto_now_add=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)

    def save(self, *args, **kwargs):
        super().save(*args, **kwargs)
        # Keep dealer and dealership active flags in sync with verification status
        approved = self.status == self.Status.APPROVED
        self.dealership.is_active = approved
        self.dealership.save(update_fields=["is_active"])
        self.dealership.dealer.is_verified = approved
        self.dealership.dealer.save(update_fields=["is_verified"])

    def __str__(self):
        return f"{self.dealership.name} - {self.status}"


class Category(models.Model):
    name = models.CharField(max_length=100)
    slug = models.SlugField(max_length=120, unique=True, blank=True)
    search_term = models.CharField(max_length=100, blank=True)
    icon_name = models.CharField(
        max_length=50, blank=True, help_text="Frontend icon identifier e.g. PlantIcon"
    )
    parent = models.ForeignKey(
        "self",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="subcategories",
    )

    class Meta:
        verbose_name_plural = "Categories"
        unique_together = ("name", "parent")

    def save(self, *args, **kwargs):
        if not self.slug:
            base_slug = slugify(
                f"{self.parent.name}-{self.name}" if self.parent else self.name
            )
            self.slug = base_slug
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.parent.name} > {self.name}" if self.parent else self.name


class Product(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    dealership = models.ForeignKey(
        Dealership, on_delete=models.CASCADE, related_name="products"
    )
    category = models.ForeignKey(
        Category, on_delete=models.PROTECT, related_name="products"
    )
    name = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    price = models.DecimalField(max_digits=12, decimal_places=2)
    unit = models.CharField(
        max_length=50,
        default="unit",
        help_text="e.g., kg, 50kg bag, liter, piece, hour",
    )
    stock_quantity = models.PositiveIntegerField(default=0)
    image = models.ImageField(upload_to="products/", null=True, blank=True)
    is_available = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.name} ({self.dealership.name})"


class PaymentMethod(models.Model):
    class MethodType(models.TextChoices):
        CASH = "CASH", "Cash"
        MOMO = "MOMO", "Mobile Money"

    class PaymentStatus(models.TextChoices):
        PENDING = "PENDING", "Pending"
        COMPLETED = "COMPLETED", "Completed"
        FAILED = "FAILED", "Failed"
        REFUNDED = "REFUNDED", "Refunded"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    method = models.CharField(max_length=10, choices=MethodType.choices)
    status = models.CharField(
        max_length=15, choices=PaymentStatus.choices, default=PaymentStatus.PENDING
    )
    payer_phone = models.CharField(
        max_length=20, blank=True, help_text="Used if paying via MoMo"
    )
    transaction_reference = models.CharField(
        max_length=120, blank=True, help_text="Generic receipt or MoMo transaction ID"
    )
    paid_at = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f"{self.method} - {self.status}"


class Order(models.Model):
    class FulfillmentType(models.TextChoices):
        DELIVERY = "DELIVERY", "Delivery"
        PICKUP = "PICKUP", "Farmer Pickup"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    farmer = models.ForeignKey(Farmer, on_delete=models.CASCADE, related_name="orders")
    payment = models.OneToOneField(
        PaymentMethod, on_delete=models.PROTECT, related_name="order"
    )
    fulfillment_type = models.CharField(
        max_length=10, choices=FulfillmentType.choices, default=FulfillmentType.DELIVERY
    )
    total_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)  # type: ignore
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Order {str(self.id)[:8]} by {self.farmer}"


class OrderItem(models.Model):
    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending Dealer Confirmation"
        ACCEPTED = "ACCEPTED", "Accepted"
        REJECTED = "REJECTED", "Rejected"
        FULFILLED = "FULFILLED", "Fulfilled / Completed"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey(
        Product, on_delete=models.PROTECT, related_name="order_items"
    )
    dealership = models.ForeignKey(
        Dealership, on_delete=models.PROTECT, related_name="order_items"
    )
    quantity = models.PositiveIntegerField(default=1)
    unit_price = models.DecimalField(
        max_digits=12, decimal_places=2, help_text="Price snapshot at checkout"
    )
    status = models.CharField(
        max_length=15, choices=Status.choices, default=Status.PENDING
    )

    @property
    def subtotal(self):
        return self.quantity * self.unit_price

    def __str__(self):
        return f"{self.quantity}x {self.product.name} ({self.status})"


class Delivery(models.Model):
    class TrackingStatus(models.TextChoices):
        PREPARING = "PREPARING", "Preparing Order"
        IN_TRANSIT = "IN_TRANSIT", "In Transit"
        DELIVERED = "DELIVERED", "Delivered"
        CANCELLED = "CANCELLED", "Cancelled"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    order_item = models.OneToOneField(
        OrderItem, on_delete=models.CASCADE, related_name="delivery"
    )
    # Drop-off coordinates from Leaflet map
    dropoff_latitude = models.DecimalField(max_digits=9, decimal_places=6)
    dropoff_longitude = models.DecimalField(max_digits=9, decimal_places=6)
    dropoff_label = models.CharField(max_length=255, blank=True)

    # Live courier/dealer marker coordinates for Leaflet tracking
    current_latitude = models.DecimalField(
        max_digits=9, decimal_places=6, null=True, blank=True
    )
    current_longitude = models.DecimalField(
        max_digits=9, decimal_places=6, null=True, blank=True
    )

    status = models.CharField(
        max_length=15, choices=TrackingStatus.choices, default=TrackingStatus.PREPARING
    )
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = "Deliveries"

    def __str__(self):
        return f"Delivery for {self.order_item} - {self.status}"


class ProductReview(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    order_item = models.OneToOneField(
        OrderItem, on_delete=models.CASCADE, related_name="product_review"
    )
    reviewer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="product_reviews",
    )
    rating = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)]
    )
    comment = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.CheckConstraint(
                condition=models.Q(rating__gte=1) & models.Q(rating__lte=5),
                name="product_review_rating_1_to_5",
            )
        ]

    def __str__(self):
        return f"{self.rating}/5 review for {self.order_item.product.name}"
