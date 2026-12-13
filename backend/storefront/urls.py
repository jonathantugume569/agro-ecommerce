from django.urls import include, path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView

from .views import *

router = DefaultRouter()
router.register(r"categories", CategoryViewSet, basename="category")
router.register(r"dealerships", DealershipViewSet, basename="dealership")
router.register(r"verifications", VerificationViewSet, basename="verification")
router.register(r"products", ProductViewSet, basename="product")
router.register(r"orders", OrderViewSet, basename="order")
router.register(
    r"dealer/order-items", DealerOrderItemViewSet, basename="dealer-order-item"
)
router.register(r"deliveries", DeliveryViewSet, basename="delivery")
router.register(r"reviews", ProductReviewViewSet, basename="product-review")

urlpatterns = [
    # Auth & Registration
    path("auth/login/", CustomTokenObtainPairView.as_view(), name="token_obtain_pair"),
    path("auth/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("auth/register/farmer/", RegisterFarmerView.as_view(), name="register_farmer"),
    path("auth/register/dealer/", RegisterDealerView.as_view(), name="register_dealer"),
    path("auth/me/", MeView.as_view(), name="auth_me"),
    # Marketplace & Operations
    path("", include(router.urls)),
]
