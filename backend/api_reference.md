# Agro-Marketplace API Reference

**Base URL:** `http://localhost:8000/api/`  
**Authentication:** Bearer JWT (`Authorization: Bearer <access_token>`)  
**Content Types:** `application/json` (default) or `multipart/form-data` (for file/image uploads)

---

## 1. Authentication & User Profiles

### 1.1 Login (Obtain JWT Pair)
* **Endpoint:** `POST /auth/login/`
* **Permission:** Public (`AllowAny`)
* **Request Body:**
```json
{
  "username": "john_farmer",
  "password": "securepassword123"
}
```
* **Response (`200 OK`):**
```json
{
  "refresh": "eyJhbGciOiJIUzI1NiIs...",
  "access": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "b1a7c8d2-...",
    "username": "john_farmer",
    "email": "john@farm.ug",
    "phone_number": "+256700000001",
    "first_name": "John",
    "last_name": "Doe",
    "role": "FARMER",
    "is_verified": null,
    "farmer_profile": {
      "id": 1,
      "farm_name": "Green Valley Farm",
      "latitude": "0.347596",
      "longitude": "32.582520",
      "location_label": "Wakiso District"
    },
    "dealership": null
  }
}
```

---

### 1.2 Refresh Access Token
* **Endpoint:** `POST /auth/refresh/`
* **Permission:** Public (`AllowAny`)
* **Request Body:**
```json
{
  "refresh": "eyJhbGciOiJIUzI1NiIs..."
}
```
* **Response (`200 OK`):**
```json
{
  "access": "eyJhbGciOiJIUzI1NiIs...",
  "refresh": "eyJhbGciOiJIUzI1NiIs..."
}
```

---

### 1.3 Register Farmer
* **Endpoint:** `POST /auth/register/farmer/`
* **Permission:** Public (`AllowAny`)
* **Request Body:**
```json
{
  "username": "john_farmer",
  "email": "john@farm.ug",
  "phone_number": "+256700000001",
  "password": "securepassword123",
  "first_name": "John",
  "last_name": "Doe",
  "farm_name": "Green Valley Farm",
  "latitude": "0.347596",
  "longitude": "32.582520",
  "location_label": "Wakiso District"
}
```
* **Response (`201 Created`):** Returns created user payload (`id`, `username`, `email`, `phone_number`, `farm_name`, `latitude`, `longitude`, `location_label`).

---

### 1.4 Register Dealer
* **Endpoint:** `POST /auth/register/dealer/`
* **Permission:** Public (`AllowAny`)
* **Request Body:**
```json
{
  "username": "kampala_agro",
  "email": "sales@kampalaagro.ug",
  "phone_number": "+256700000002",
  "password": "securepassword123",
  "first_name": "Sarah",
  "last_name": "Namukasa",
  "national_id_number": "CM90012345678X"
}
```
* **Response (`201 Created`):** Returns created dealer user details (account starts with `is_verified: false`).

---

### 1.5 Current User Profile
* **Endpoint:** `GET /auth/me/` | `PATCH /auth/me/`
* **Permission:** Authenticated (`IsAuthenticated`)
* **Response (`200 OK`):** Full `UserProfileSerializer` object including nested `farmer_profile` or `dealership` + `verification_status`.

---

### 1.6 Update Farmer Leaflet Map Pin
* **Endpoint:** `PATCH /auth/me/farmer-location/`
* **Permission:** Farmer (`IsFarmer`)
* **Request Body:**
```json
{
  "farm_name": "Green Valley Farm",
  "latitude": "0.351200",
  "longitude": "32.590100",
  "location_label": "Gayaza Road, Kasangati"
}
```
* **Response (`200 OK`):** Updated `farmer_profile` object.

---

## 2. Categories

### 2.1 List All Categories & Subcategories
* **Endpoint:** `GET /categories/`
* **Permission:** Public (`AllowAny`)
* **Response (`200 OK`):**
```json
[
  {
    "id": 1,
    "name": "Seeds",
    "slug": "seeds",
    "search_term": "seeds",
    "icon_name": "PlantIcon",
    "parent": null,
    "subcategories": [
      {
        "id": 2,
        "name": "Vegetables",
        "slug": "seeds-vegetables",
        "search_term": "",
        "icon_name": ""
      }
    ]
  }
]
```

### 2.2 Manage Categories (Admin)
* `POST /categories/` — Create category or subcategory (`parent`: `<parent_id>` or `null`)
* `PATCH /categories/{id}/` — Update category
* `DELETE /categories/{id}/` — Delete category
* **Permission:** Admin (`IsAdminRole`)

---

## 3. Dealerships & Admin Verification

### 3.1 Create Dealership (Submits for Verification)
* **Endpoint:** `POST /dealerships/`
* **Permission:** Dealer (`IsDealer`)
* **Content-Type:** `multipart/form-data`
* **Form Fields:**
  * `name` (string, required)
  * `description` (string, optional)
  * `license_number` (string, required, unique)
  * `registration_document` (file, required — PDF/image)
  * `logo` (image, optional)
  * `latitude` (decimal, required — Leaflet pin)
  * `longitude` (decimal, required — Leaflet pin)
  * `location_label` (string, optional)
* **Behavior:** Creates the `Dealership` (`is_active: false`) and automatically creates a `Verification` record with `status: "PENDING"`.

---

### 3.2 Get Dealer's Own Dealership
* **Endpoint:** `GET /dealerships/mine/`
* **Permission:** Dealer (`IsDealer`)
* **Response (`200 OK`):**
```json
{
  "id": "4e89a1c0-...",
  "name": "Kampala Agro Inputs Ltd",
  "dealer_name": "Sarah Namukasa",
  "description": "Certified seeds and fertilizers",
  "license_number": "MAAIF-2026-8841",
  "registration_document": "http://localhost:8000/media/dealerships/docs/cert.pdf",
  "logo": "http://localhost:8000/media/dealerships/logos/logo.png",
  "latitude": "0.313611",
  "longitude": "32.581111",
  "location_label": "Container Village, Kampala",
  "is_active": false,
  "verification_status": "PENDING",
  "verification_notes": "",
  "created_at": "2026-12-10T08:00:00Z"
}
```

---

### 3.3 List / Retrieve / Update Dealerships
* `GET /dealerships/` — Lists all active dealerships (plus the dealer's own pending dealership if authenticated as that dealer, or all dealerships if Admin).
* `GET /dealerships/{id}/` — Retrieve single dealership details and coordinates.
* `PATCH /dealerships/{id}/` — Update own dealership details (`multipart/form-data` or `application/json`).

---

### 3.4 Verification Queue (Admin & Dealer)
* **Endpoint:** `GET /verifications/`
* **Query Params:** `?status=PENDING` (`PENDING` | `APPROVED` | `REJECTED`)
* **Permission:** Authenticated (Admins see all; Dealers see only their own)
* **Response (`200 OK`):**
```json
[
  {
    "id": "9f21c3b4-...",
    "dealership": "4e89a1c0-...",
    "dealership_name": "Kampala Agro Inputs Ltd",
    "dealer_username": "kampala_agro",
    "license_number": "MAAIF-2026-8841",
    "registration_document": "http://localhost:8000/media/dealerships/docs/cert.pdf",
    "status": "PENDING",
    "admin_notes": "",
    "submitted_at": "2026-12-10T08:00:00Z",
    "reviewed_at": null
  }
]
```

---

### 3.5 Approve Dealership (Admin)
* **Endpoint:** `POST /verifications/{id}/approve/`
* **Permission:** Admin (`IsAdminRole`)
* **Request Body:**
```json
{
  "admin_notes": "License verified against registry."
}
```
* **Behavior:** Sets `Verification.status = "APPROVED"`, `Dealership.is_active = true`, and `Dealer.is_verified = true`.

---

### 3.6 Reject Dealership (Admin)
* **Endpoint:** `POST /verifications/{id}/reject/`
* **Permission:** Admin (`IsAdminRole`)
* **Request Body:**
```json
{
  "admin_notes": "Uploaded registration document is expired."
}
```
* **Behavior:** Sets `Verification.status = "REJECTED"`, keeps `Dealership.is_active = false`.

---

## 4. Marketplace Products

### 4.1 List & Filter Products (Leaflet Map & Search)
* **Endpoint:** `GET /products/`
* **Permission:** Public (`AllowAny`)
* **Query Parameters:**
  * `category`: Category or subcategory `slug` or numeric `id` (e.g., `?category=seeds` or `?category=seeds-vegetables`)
  * `dealership`: Dealership UUID
  * `search`: Search across product name, description, category name, and dealership name
  * `ordering`: `price`, `-price`, `created_at`, `-created_at`, `stock_quantity`
  * `min_lat`, `max_lat`, `min_lng`, `max_lng`: Leaflet map bounding-box filter (all 4 required together)
  * `mine=true`: When authenticated as a `DEALER`, returns all products belonging to their dealership (including `is_available: false`)
* **Response (`200 OK`):**
```json
[
  {
    "id": "7c31e2a1-...",
    "dealership": "4e89a1c0-...",
    "dealership_name": "Kampala Agro Inputs Ltd",
    "dealership_latitude": "0.313611",
    "dealership_longitude": "32.581111",
    "dealership_location_label": "Container Village, Kampala",
    "category": 2,
    "category_name": "Vegetables",
    "name": "Hybrid Tomato Seeds (Rio Grande)",
    "description": "High-yield disease-resistant tomato seeds.",
    "price": "25000.00",
    "unit": "100g tin",
    "stock_quantity": 45,
    "image": "http://localhost:8000/media/products/tomato_seeds.jpg",
    "is_available": true,
    "created_at": "2026-12-10T09:15:00Z",
    "updated_at": "2026-12-10T09:15:00Z"
  }
]
```

---

### 4.2 Create / Update / Delete Product
* `POST /products/` — Create a product (`multipart/form-data` or `application/json`)
* `GET /products/{id}/` — Retrieve product detail
* `PATCH /products/{id}/` — Update price, stock, image, or `is_available`
* `DELETE /products/{id}/` — Remove product
* **Permission:** Verified Dealer (`IsVerifiedDealer`) — returns `403 Forbidden` if dealership is unverified.

---

## 5. Farmer Orders & Checkout

### 5.1 Place Multi-Dealer Order
* **Endpoint:** `POST /orders/`
* **Permission:** Farmer (`IsFarmer`)
* **Request Body (Delivery Example):**
```json
{
  "payment_method": "MOMO",
  "payer_phone": "+256700000001",
  "transaction_reference": "",
  "fulfillment_type": "DELIVERY",
  "dropoff_latitude": "0.347596",
  "dropoff_longitude": "32.582520",
  "dropoff_label": "Main Gate, Green Valley Farm",
  "notes": "Call on arrival at the gate.",
  "items": [
    {
      "product_id": "7c31e2a1-...",
      "quantity": 2
    },
    {
      "product_id": "8d42f3b2-...",
      "quantity": 1
    }
  ]
}
```
* **Notes on `fulfillment_type`:**
  * `"DELIVERY"`: Uses provided `dropoff_latitude`/`dropoff_longitude` (or falls back to the farmer's saved profile coordinates).
  * `"PICKUP"`: Coordinates are optional; no `Delivery` tracking records will be created.
* **Response (`201 Created`):**
```json
{
  "id": "a1b2c3d4-...",
  "fulfillment_type": "DELIVERY",
  "has_tracking": true,
  "total_amount": "85000.00",
  "notes": "Call on arrival at the gate.",
  "payment": {
    "id": "p9876543-...",
    "method": "MOMO",
    "status": "PENDING",
    "payer_phone": "+256700000001",
    "transaction_reference": "",
    "paid_at": null
  },
  "items": [
    {
      "id": "i1111111-...",
      "order": "a1b2c3d4-...",
      "product": "7c31e2a1-...",
      "product_name": "Hybrid Tomato Seeds (Rio Grande)",
      "product_unit": "100g tin",
      "product_image": "http://localhost:8000/media/products/tomato_seeds.jpg",
      "dealership": "4e89a1c0-...",
      "dealership_name": "Kampala Agro Inputs Ltd",
      "dealership_latitude": "0.313611",
      "dealership_longitude": "32.581111",
      "fulfillment_type": "DELIVERY",
      "farmer_name": "john_farmer",
      "farmer_phone": "+256700000001",
      "quantity": 2,
      "unit_price": "25000.00",
      "subtotal": "50000.00",
      "status": "PENDING",
      "delivery": null
    }
  ],
  "created_at": "2026-12-10T10:00:00Z"
}
```

---

### 5.2 List & Retrieve Farmer Orders
* `GET /orders/` — Lists all orders placed by the logged-in farmer, newest first.
* `GET /orders/{id}/` — Retrieves full order breakdown, item statuses, and nested `delivery` tracking data.

---

### 5.3 Confirm / Update Generic Payment Status
* **Endpoint:** `POST /orders/{id}/confirm-payment/`
* **Permission:** Farmer (`IsFarmer`)
* **Request Body:**
```json
{
  "status": "COMPLETED",
  "transaction_reference": "TXN-99283741"
}
```
* **Allowed `status` values:** `PENDING`, `COMPLETED`, `FAILED`, `REFUNDED`
* **Response (`200 OK`):** Updated `payment` object with `paid_at` timestamp populated when `COMPLETED`.

---

## 6. Dealer Incoming Order Items

### 6.1 List & Retrieve Incoming Order Items
* **Endpoint:** `GET /dealer/order-items/` | `GET /dealer/order-items/{id}/`
* **Query Params:** `?status=PENDING` (`PENDING` | `ACCEPTED` | `REJECTED` | `FULFILLED`)
* **Permission:** Verified Dealer (`IsVerifiedDealer`)

---

### 6.2 Accept Order Item
* **Endpoint:** `POST /dealer/order-items/{id}/accept/`
* **Permission:** Verified Dealer (`IsVerifiedDealer`)
* **Request Body (Optional override if farmer had no saved farm pin):**
```json
{
  "dropoff_latitude": "0.347596",
  "dropoff_longitude": "32.582520",
  "dropoff_label": "Wakiso District"
}
```
* **Behavior:**
  * Changes `OrderItem.status` from `PENDING` to `ACCEPTED`.
  * If `fulfillment_type == "DELIVERY"`, automatically initializes a `Delivery` record (`status: "PREPARING"`) with `current_latitude`/`current_longitude` set to the dealership's coordinates.
  * If `fulfillment_type == "PICKUP"`, no `Delivery` record is created.

---

### 6.3 Reject Order Item
* **Endpoint:** `POST /dealer/order-items/{id}/reject/`
* **Permission:** Verified Dealer (`IsVerifiedDealer`)
* **Behavior:** Sets `OrderItem.status = "REJECTED"` and automatically restores `OrderItem.quantity` back to `Product.stock_quantity`.

---

### 6.4 Mark Order Item Fulfilled (Pickup or Completed)
* **Endpoint:** `POST /dealer/order-items/{id}/fulfill/`
* **Permission:** Verified Dealer (`IsVerifiedDealer`)
* **Behavior:** Transitions `ACCEPTED` item to `FULFILLED` (primarily used when a farmer picks up their order in person; if a `Delivery` exists, also marks it `DELIVERED`).

---

## 7. Live Delivery Tracking (Leaflet)

*Note: Only exists for `ACCEPTED` order items where `fulfillment_type == "DELIVERY"`.*

### 7.1 List & Retrieve Deliveries
* `GET /deliveries/` — Lists deliveries for the authenticated user (Dealer sees their outgoing deliveries; Farmer sees their incoming deliveries).
* `GET /deliveries/{id}/` — Poll this endpoint on the React Leaflet map to render:
  * **Origin Marker:** `[pickup_latitude, pickup_longitude]`
  * **Destination Marker:** `[dropoff_latitude, dropoff_longitude]`
  * **Live Courier Marker:** `[current_latitude, current_longitude]`
* **Response (`200 OK`):**
```json
{
  "id": "d5555555-...",
  "order_item": "i1111111-...",
  "status": "IN_TRANSIT",
  "pickup_latitude": "0.313611",
  "pickup_longitude": "32.581111",
  "pickup_label": "Container Village, Kampala",
  "dropoff_latitude": "0.347596",
  "dropoff_longitude": "32.582520",
  "dropoff_label": "Main Gate, Green Valley Farm",
  "current_latitude": "0.331200",
  "current_longitude": "32.581900",
  "updated_at": "2026-12-10T10:35:00Z"
}
```

---

### 7.2 Update Delivery Status & Live Coordinates (Dealer)
* **Endpoint:** `PATCH /deliveries/{id}/`
* **Permission:** Owning Dealer (`IsAuthenticated` + dealership ownership check)
* **Request Body:**
```json
{
  "status": "IN_TRANSIT",
  "current_latitude": "0.331200",
  "current_longitude": "32.581900"
}
```
* **Allowed `status` values:** `PREPARING`, `IN_TRANSIT`, `DELIVERED`, `CANCELLED`
* **Behavior:** Setting `status` to `"DELIVERED"` automatically marks the parent `OrderItem.status` as `"FULFILLED"`.

---

## 8. Product Reviews

* `GET /reviews/?product=<product-uuid>` — Public list of reviews for a product.
* `GET /reviews/{review-uuid}/` — Retrieve a review.
* `POST /reviews/` — Create a product review as an authenticated farmer.
* **Request Body:**
```json
{
  "order_item": "i1111111-...",
  "rating": 5,
  "comment": "Arrived safely and matched the description."
}
```
* A farmer may review a product only after their own order item has been fulfilled and its delivery status is `DELIVERED`. Each farmer can review a product once.