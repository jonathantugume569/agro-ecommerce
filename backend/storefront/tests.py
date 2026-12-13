from decimal import Decimal

from django.test import TestCase
from rest_framework.test import APIClient

from .models import (
    Category,
    Dealership,
    Dealer,
    Farmer,
    OrderItem,
    Product,
    User,
    Verification,
)


class MarketplaceFlowIntegrationTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.farmer_user = User.objects.create_user(
            username="flow_farmer",
            password="SecurePass!234",
            phone_number="+256700000101",
            role=User.Role.FARMER,
        )
        Farmer.objects.create(
            user=self.farmer_user,
            latitude=Decimal("0.347596"),
            longitude=Decimal("32.582520"),
            location_label="Farm gate",
        )
        self.dealer_user = User.objects.create_user(
            username="flow_dealer",
            password="SecurePass!234",
            phone_number="+256700000102",
            role=User.Role.DEALER,
        )
        dealer_profile = Dealer.objects.create(
            user=self.dealer_user,
            is_verified=True,
        )
        self.dealership = Dealership.objects.create(
            dealer=dealer_profile,
            name="Flow Test Agro",
            license_number="FLOW-TEST-001",
            registration_document="dealerships/docs/flow-test.pdf",
            latitude=Decimal("0.313611"),
            longitude=Decimal("32.581111"),
            location_label="Kampala",
            is_active=True,
        )
        self.verification = Verification.objects.create(
            dealership=self.dealership,
        )
        self.dealership.is_active = True
        self.dealership.save(update_fields=["is_active"])
        dealer_profile.is_verified = True
        dealer_profile.save(update_fields=["is_verified"])
        category = Category.objects.create(name="Flow Test Category")
        self.product = Product.objects.create(
            dealership=self.dealership,
            category=category,
            name="Flow Test Seed",
            price=Decimal("12500.00"),
            unit="kg",
            stock_quantity=8,
        )

    def authenticate(self, username):
        user = self.farmer_user if username == "flow_farmer" else self.dealer_user
        response = self.client.post(
            "/api/auth/login/",
            {"username": username, "password": "SecurePass!234"},
            format="json",
        )
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data["user"]["id"], str(user.id))
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {response.data['access']}"
        )

    def test_farmer_order_dealer_delivery_and_admin_verification(self):
        self.authenticate("flow_farmer")
        order_response = self.client.post(
            "/api/orders/",
            {
                "payment_method": "CASH",
                "fulfillment_type": "DELIVERY",
                "dropoff_latitude": "0.351200",
                "dropoff_longitude": "32.590100",
                "dropoff_label": "North gate",
                "items": [{"product_id": str(self.product.id), "quantity": 2}],
            },
            format="json",
        )
        self.assertEqual(order_response.status_code, 201, order_response.data)
        order = order_response.data
        item_id = order["items"][0]["id"]
        self.assertEqual(order["total_amount"], "25000.00")
        self.assertEqual(order["items"][0]["status"], OrderItem.Status.PENDING)

        self.authenticate("flow_dealer")
        accept_response = self.client.post(
            f"/api/dealer/order-items/{item_id}/accept/",
            {},
            format="json",
        )
        self.assertEqual(accept_response.status_code, 200, accept_response.data)
        self.assertIsNotNone(accept_response.data["delivery"])
        delivery_id = accept_response.data["delivery"]["id"]

        tracking_response = self.client.patch(
            f"/api/deliveries/{delivery_id}/",
            {
                "status": "IN_TRANSIT",
                "current_latitude": "0.331200",
                "current_longitude": "32.581900",
            },
            format="json",
        )
        self.assertEqual(tracking_response.status_code, 200, tracking_response.data)
        self.assertEqual(tracking_response.data["status"], "IN_TRANSIT")

        self.authenticate("flow_farmer")
        farmer_deliveries = self.client.get("/api/deliveries/")
        self.assertEqual(farmer_deliveries.status_code, 200)
        self.assertEqual(farmer_deliveries.data[0]["id"], delivery_id)
        farmer_orders = self.client.get("/api/orders/")
        self.assertEqual(farmer_orders.status_code, 200)
        self.assertEqual(
            farmer_orders.data[0]["items"][0]["delivery"]["status"],
            "IN_TRANSIT",
        )
        unavailable_review = self.client.post(
            "/api/reviews/",
            {
                "order_item": item_id,
                "rating": 5,
                "comment": "Arrived safely.",
            },
            format="json",
        )
        self.assertEqual(unavailable_review.status_code, 400)

        self.authenticate("flow_dealer")
        delivery_response = self.client.patch(
            f"/api/deliveries/{delivery_id}/",
            {"status": "DELIVERED"},
            format="json",
        )
        self.assertEqual(delivery_response.status_code, 200, delivery_response.data)

        self.authenticate("flow_farmer")
        review_response = self.client.post(
            "/api/reviews/",
            {
                "order_item": item_id,
                "rating": 5,
                "comment": "Arrived safely.",
            },
            format="json",
        )
        self.assertEqual(review_response.status_code, 201, review_response.data)
        product_reviews = self.client.get(
            "/api/reviews/",
            {"product": str(self.product.id)},
        )
        self.assertEqual(product_reviews.status_code, 200)
        self.assertEqual(product_reviews.data[0]["id"], review_response.data["id"])
        duplicate_review = self.client.post(
            "/api/reviews/",
            {
                "order_item": item_id,
                "rating": 4,
                "comment": "Duplicate review.",
            },
            format="json",
        )
        self.assertEqual(duplicate_review.status_code, 400)

        admin = User.objects.create_user(
            username="flow_admin",
            password="SecurePass!234",
            phone_number="+256700000103",
            role=User.Role.ADMIN,
            is_staff=True,
        )
        admin_login = self.client.post(
            "/api/auth/login/",
            {"username": admin.username, "password": "SecurePass!234"},
            format="json",
        )
        self.assertEqual(admin_login.status_code, 200, admin_login.data)
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {admin_login.data['access']}"
        )
        queue = self.client.get("/api/verifications/", {"status": "PENDING"})
        self.assertEqual(queue.status_code, 200)
        self.assertEqual(queue.data[0]["id"], str(self.verification.id))
        approval = self.client.post(
            f"/api/verifications/{self.verification.id}/approve/",
            {"admin_notes": "Documents reviewed."},
            format="json",
        )
        self.assertEqual(approval.status_code, 200, approval.data)
        self.assertEqual(approval.data["status"], "APPROVED")
