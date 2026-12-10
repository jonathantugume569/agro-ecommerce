from rest_framework import permissions


class IsFarmer(permissions.BasePermission):
    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and request.user.role == "FARMER"
            and hasattr(request.user, "farmer_profile")
        )


class IsDealer(permissions.BasePermission):
    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and request.user.role == "DEALER"
            and hasattr(request.user, "dealer_profile")
        )


class IsVerifiedDealer(permissions.BasePermission):
    message = "Your dealership must be verified by an admin before listing products."

    def has_permission(self, request, view):
        if not (request.user.is_authenticated and request.user.role == "DEALER"):
            return False
        dealer = getattr(request.user, "dealer_profile", None)
        dealership = getattr(dealer, "dealership", None)
        return bool(
            dealer and dealer.is_verified and dealership and dealership.is_active
        )


class IsAdminRole(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and (
            request.user.role == "ADMIN" or request.user.is_staff
        )
