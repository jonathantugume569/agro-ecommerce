# Agro E-commerce API Reference

This reference documents the REST endpoints currently registered by the Django backend.

## At a glance

| Item | Details |
|---|---|
| Base URL | `http://localhost:8000` (replace with your deployed backend URL) |
| API prefix | `/api/` |
| Authentication | JWT bearer access token, except where marked **Public** |
| Content types | JSON by default; use `multipart/form-data` for image or document uploads |
| Trailing slash | Include the trailing slash shown in each route |

Send a token with protected requests:

```http
Authorization: Bearer <access-token>
Content-Type: application/json
```

List endpoints use page-number pagination by default:

```json
{
  "count": 42,
  "next": "http://localhost:8000/api/catalog/products/?page=2",
  "previous": null,
  "results": []
}
```

The default page size is 12. Use `?page=<number>` and `?page_size=<number>` to navigate; the maximum page size is 100. Category lists are not paginated.

## Authentication and accounts

### Register

`POST /api/accounts/register/` — **Public**

Create a farmer or dealer account. Send as `multipart/form-data` when including a profile image.

| Field | Required | Notes |
|---|---:|---|
| `username` | Yes | |
| `email` | Yes | Must be unique |
| `password` | Yes | Must pass Django's configured password validators |
| `role` | Yes | `farmer` or `dealer` |
| `phone` | No | |
| `location` | No | Initial profile location |
| `district` | No | Initial profile district |
| `business_name` | Dealer only | Required for dealers |
| `license_number` | Dealer only | Required and unique for dealers |
| `profile_picture` | No | Dealer profile image upload |

Farmer-only profile fields such as farm size and crops can be changed later via the profile endpoint.

**201 Created**

```json
{
  "id": 12,
  "username": "sam",
  "email": "sam@example.com",
  "phone": "",
  "role": "farmer",
  "profile": {
    "location": "Kampala",
    "district": "Central",
    "preferred_payment_method": "",
    "farm_size_acres": null,
    "main_crops": ""
  }
}
```

For dealer accounts, `profile` contains dealer fields as shown under [Profile](#profile).

### Log in

`POST /api/accounts/login/` — **Public**

```json
{
  "username": "sam",
  "password": "your-password"
}
```

**200 OK**

```json
{
  "refresh": "<refresh-token>",
  "access": "<access-token>",
  "user": {
    "id": 12,
    "username": "sam",
    "email": "sam@example.com",
    "phone": "",
    "role": "farmer",
    "profile": {}
  }
}
```

The access token is valid for two hours and the refresh token for seven days.

### Refresh access token

`POST /api/accounts/token/refresh/` — **Public**

```json
{
  "refresh": "<refresh-token>"
}
```

**200 OK**

```json
{
  "access": "<new-access-token>"
}
```

### Get current user

`GET /api/accounts/me/` — **Authenticated**

Returns the current user's user object, including their role-specific `profile` (same shape as the registration response).

### Profile

`GET /api/accounts/profile/` — **Authenticated**

`PUT` or `PATCH /api/accounts/profile/` — **Authenticated**

Read or update the current user's role-specific profile. Use `multipart/form-data` when uploading a dealer profile picture.

Farmer profile fields:

| Field | Type |
|---|---|
| `location` | string |
| `district` | string |
| `preferred_payment_method` | string: `cash`, `mobile_money`, or empty |
| `farm_size_acres` | decimal or `null` |
| `main_crops` | string |

Dealer profile fields:

| Field | Writable | Notes |
|---|---:|---|
| `id` | No | |
| `business_name` | Yes | |
| `license_number` | Yes | |
| `location` | Yes | |
| `district` | Yes | |
| `description` | Yes | |
| `is_verified` | No | Admin-managed |
| `verified_at` | No | Admin-managed |
| `profile_picture` | Yes | Image upload |

**200 OK** returns the selected profile object. For example:

```json
{
  "id": 7,
  "business_name": "Green Valley Supplies",
  "license_number": "DL-1007",
  "location": "Kampala",
  "district": "Central",
  "description": "",
  "is_verified": false,
  "verified_at": null,
  "profile_picture": null
}
```

An authenticated account without a corresponding farmer/dealer profile receives `404`.

### Browse verified dealers

`GET /api/accounts/dealers/` — **Public**

Optional query parameter: `q` searches business name, location, and district. Results are paginated.

`GET /api/accounts/dealers/{id}/` — **Public**

Returns one verified dealer. Unverified or missing dealers return `404`.

Both endpoints return dealer summaries:

```json
{
  "id": 7,
  "business_name": "Green Valley Supplies",
  "location": "Kampala",
  "district": "Central",
  "description": "",
  "is_verified": true,
  "profile_picture": null
}
```

### Dealer verification requests

`GET /api/accounts/verification/` — **Dealer**

Returns the signed-in dealer's verification requests, newest first. Results are paginated.

`POST /api/accounts/verification/` — **Dealer**

Submit a verification document using `multipart/form-data`.

| Field | Required | Notes |
|---|---:|---|
| `document` | Yes | File upload |
| `notes` | No | Text |

**201 Created** returns a verification request object with its initial `status` (`pending`).

```json
{
  "id": 31,
  "business_name": "Green Valley Supplies",
  "license_number": "DL-1007",
  "dealer_username": "greenvalley",
  "document": "http://localhost:8000/media/verification_docs/license.pdf",
  "notes": "Business registration document.",
  "status": "pending",
  "admin_notes": "",
  "created_at": "2025-01-15T10:30:00Z",
  "reviewed_at": null
}
```

### Admin: list verification requests

`GET /api/accounts/admin/verifications/` — **Admin**

Optional query parameter: `status` (`pending`, `approved`, or `rejected`). Results are paginated.
Each result uses the verification request shape above.

### Admin: review verification request

`POST /api/accounts/admin/verifications/{id}/review/` — **Admin**

```json
{
  "action": "approve",
  "admin_notes": "Documents checked."
}
```

`action` is required and must be `approve` or `reject`; `admin_notes` is optional.

**200 OK** returns the updated verification request using the shape above, with the updated `status`, `admin_notes`, and `reviewed_at`.

### Admin: list users

`GET /api/accounts/admin/users/` — **Admin**

Optional query parameters:

| Parameter | Description |
|---|---|
| `role` | Filter by `farmer`, `dealer`, or `admin` |
| `q` | Search username or email |

Returns a paginated list of user objects.

## Catalog

### Categories

`GET /api/catalog/categories/` — **Public**

Returns all categories as an unpaginated array.

`POST /api/catalog/categories/` — **Admin**

```json
{
  "name": "Seeds",
  "description": "Seeds for planting"
}
```

`name` is required and unique. `description` is optional; `slug` is generated by the backend.

`GET /api/catalog/categories/{id}/` — **Public**

`PUT` or `PATCH /api/catalog/categories/{id}/` — **Admin**

`DELETE /api/catalog/categories/{id}/` — **Admin**

The category representation is:

```json
{
  "id": 3,
  "name": "Seeds",
  "slug": "seeds",
  "description": "Seeds for planting"
}
```

Successful create returns `201 Created`; reads and updates return `200 OK`; delete returns `204 No Content`. A category referenced by products cannot be deleted.

### Products

`GET /api/catalog/products/` — **Public**

`POST /api/catalog/products/` — **Verified dealer or admin**

Product creation accepts JSON or `multipart/form-data` (for `image`). Required fields are `name` and `category` (category ID); `description`, `unit`, and `image` are optional.

`GET /api/catalog/products/{id}/` — **Public**

`PUT`, `PATCH`, or `DELETE /api/catalog/products/{id}/` — **Admin**

Filters for list endpoint:

| Parameter | Description |
|---|---|
| `category` | Category ID |
| `category_slug` | Category slug |
| `min_price`, `max_price` | Include products having an active listing at or above/below the value |
| `location` | Match active listing or dealer location/district |
| `verified_only` | `true` limits matches to verified dealers |
| `in_stock` | `true` limits matches to active listings with stock |
| `search` | Search product name, description, or category name |
| `ordering` | `name`, `created_at`, `min_price`, or `listing_count`; prefix with `-` for descending |

Product list results include listing count and the lowest price from an active in-stock listing. The product representation is:

```json
{
  "id": 24,
  "name": "Maize seed",
  "category": 3,
  "category_name": "Seeds",
  "description": "",
  "unit": "2kg pack",
  "image": null,
  "listing_count": 4,
  "min_price": "12000.00",
  "created_at": "2025-01-15T10:30:00Z"
}
```

`listing_count` and `min_price` may be absent from representations where the list annotations are not available. Duplicate products with the same name, category, and unit are rejected.

### Compare prices for a product

`GET /api/catalog/products/{id}/compare/` — **Public**

Returns the product, a summary, and comparable listings (active listings with stock), sorted from lowest price to highest:

```json
{
  "product": {
    "id": 24,
    "name": "Maize seed",
    "category": 3,
    "category_name": "Seeds",
    "description": "",
    "unit": "2kg pack",
    "image": null,
    "listing_count": 4,
    "min_price": "12000.00",
    "created_at": "2025-01-15T10:30:00Z"
  },
  "summary": {
    "count": 2,
    "cheapest_price": "12000.00",
    "highest_price": "14500.00",
    "average_price": "13250.00",
    "cheapest_listing_id": 41
  },
  "listings": [
    {
      "id": 41,
      "is_cheapest": true,
      "below_average": true,
      "difference_from_average": "-1250.00",
      "percent_from_average": "-9.43"
    }
  ]
}
```

Each listing has the standard listing fields described below plus comparison fields. If there are no comparable listings, summary values are `null` (except `count`, which is `0`) and `listings` is empty.

### Listings

`GET /api/catalog/listings/` — **Public**

`POST /api/catalog/listings/` — **Verified dealer**

Create a listing for one product. Required fields: `product_id` and `price`. Optional writable fields: `stock` (defaults to `0`), `description`, `location`, and `is_active` (defaults to `true`). Price must be greater than zero. A dealer may have only one listing per product; edit the existing listing instead. If `location` is omitted, the dealer's location or district is used.

`GET /api/catalog/listings/mine/` — **Dealer**

Returns the signed-in dealer's listings, including inactive listings. Results are paginated.

`GET /api/catalog/listings/{id}/` — **Public**

`PUT` or `PATCH /api/catalog/listings/{id}/` — **Listing owner (verified dealer) or admin**

`DELETE /api/catalog/listings/{id}/` — **Listing owner (verified dealer) or admin**

Inactive listings are hidden from the public. The listing owner or an admin can still view them. If a listing is referenced by past orders, delete deactivates it and returns `200 OK` with a detail message instead of removing it; otherwise it returns `204 No Content`.

List and own-listings query parameters:

| Parameter | Description |
|---|---|
| `category`, `category_slug` | Filter by product category |
| `product` | Product ID |
| `dealer` | Dealer profile ID |
| `min_price`, `max_price` | Price bounds |
| `location` | Match listing location or dealer location/district |
| `verified_only` | `true` limits results to verified dealers |
| `in_stock` | `true` limits results to listings with stock |
| `is_active` | Filter by active state where available |
| `search` | Search product name, listing description, or dealer business name; on `mine`, searches product name or description |
| `ordering` | `price`, `created_at`, or `stock`; prefix with `-` for descending |

Public listing results prioritize active premium listings, then newest listings. The response includes a product summary and dealer summary:

```json
{
  "id": 41,
  "product": {
    "id": 24,
    "name": "Maize seed",
    "category": 3,
    "category_name": "Seeds",
    "unit": "2kg pack",
    "image": null
  },
  "dealer": {
    "id": 7,
    "business_name": "Green Valley Supplies",
    "location": "Kampala",
    "district": "Central",
    "is_verified": true,
    "profile_picture": null
  },
  "price": "12000.00",
  "stock": 25,
  "in_stock": true,
  "description": "",
  "location": "Kampala",
  "is_active": true,
  "is_premium": false,
  "premium_expires_at": null,
  "created_at": "2025-01-15T10:30:00Z",
  "updated_at": "2025-01-15T10:30:00Z"
}
```

`product_id` is accepted on create and update as a write-only field. The product cannot be changed after listing creation. Premium fields and timestamps are read-only.

## Orders

### List or place orders

`GET /api/orders/` — **Authenticated**

Returns the current user's orders, paginated. Farmers see orders they placed; dealers see orders they received; admins see all orders. Optional `status` filter: `pending`, `accepted`, `rejected`, or `cancelled`.

`POST /api/orders/` — **Farmer**

Place a cart. A cart containing items from multiple dealers creates one order per dealer and returns an array of orders.

```json
{
  "items": [
    { "listing": 41, "quantity": 2 },
    { "listing": 52, "quantity": 1 }
  ],
  "delivery_address": "Kampala, Central",
  "delivery_latitude": 0.3476,
  "delivery_longitude": 32.5825,
  "payment_method": "cash",
  "notes": "",
  "expected_total": "38500.00"
}
```

| Field | Required | Notes |
|---|---:|---|
| `items` | Yes | Non-empty array of `{ "listing": <id>, "quantity": <positive integer> }` |
| `delivery_address` | Yes | Maximum 255 characters |
| `delivery_latitude` | No | Decimal from -90 to 90; provide together with longitude |
| `delivery_longitude` | No | Decimal from -180 to 180; provide together with latitude |
| `payment_method` | No | `cash` or `mobile_money`; defaults to `cash` |
| `notes` | No | Defaults to empty string |
| `expected_total` | No | Optional decimal cart total; detects price changes |

All cart lines are validated before any order or stock change. Listings must be active, in stock, and from a verified dealer; farmers cannot order their own listings. Duplicate listing lines are combined. Prices are snapshotted at purchase time and stock is reduced. `expected_total`, when supplied, must match the current cart total.

**201 Created** returns an array of order objects, even for a single dealer:

```json
[
  {
    "id": 86,
    "status": "pending",
    "farmer": 12,
    "farmer_name": "Sam Farmer",
    "dealer": 18,
    "dealer_name": "Green Valley Supplies",
    "total_amount": "24000.00",
    "delivery_address": "Kampala, Central",
    "delivery_latitude": "0.347600",
    "delivery_longitude": "32.582500",
    "payment_method": "cash",
    "notes": "",
    "items": [
      {
        "id": 95,
        "listing": 41,
        "product_name": "Maize seed",
        "quantity": 2,
        "unit_price": "12000.00",
        "subtotal": "24000.00"
      }
    ],
    "created_at": "2025-01-15T10:30:00Z",
    "updated_at": "2025-01-15T10:30:00Z"
  }
]
```

### Get an order

`GET /api/orders/{id}/` — **Order participant or admin**

Returns the same order object as the order-creation response. Non-participants cannot retrieve the order.

### Cancel an order

`POST /api/orders/{id}/cancel/` — **Farmer who placed the order**

No request body. Only pending or accepted orders can be cancelled. Stock is restored.

**200 OK** returns the updated order (`status: "cancelled"`).

### Accept or reject an order

`POST /api/orders/{id}/accept/` — **Dealer who received the order**

`POST /api/orders/{id}/reject/` — **Dealer who received the order**

No request body. Only pending orders can be accepted or rejected. Rejection restores stock.

**200 OK** returns the updated order with the resulting status.

## Logistics and delivery

Delivery records are created automatically when an order is placed.

### Get delivery

`GET /api/logistics/orders/{order_id}/` — **Order participant or admin**

Returns the delivery and its chronological update history:

```json
{
  "id": 86,
  "order": 86,
  "status": "Pending",
  "receipt_confirmed": false,
  "next_statuses": ["Confirmed", "Cancelled"],
  "updates": [
    {
      "id": 140,
      "status": "Pending",
      "note": "Order placed.",
      "updated_by_name": "Sam Farmer",
      "created_at": "2025-01-15T10:30:00Z"
    }
  ],
  "created_at": "2025-01-15T10:30:00Z"
}
```

### Update delivery status

`POST /api/logistics/orders/{order_id}/status/` — **Dealer for the order**

```json
{
  "status": "Confirmed",
  "note": "Preparing the order."
}
```

`status` is required and must be one of `Pending`, `Confirmed`, `Packed`, `Dispatched`, `In transit`, `Delivered`, `Cancelled`, or `Failed`. `note` is optional (maximum 255 characters). Only transitions listed in `next_statuses` are allowed. A delivery `Cancelled` transition also cancels a pending/accepted order and restores its stock.

**200 OK** returns the updated delivery object.

### Confirm receipt

`POST /api/logistics/orders/{order_id}/confirm/` — **Farmer who placed the order**

No request body. The delivery must have status `Delivered`, and receipt must not already be confirmed.

**200 OK** returns the updated delivery object with `receipt_confirmed: true`.

## Errors and permissions

Errors use Django REST Framework's response format. Validation failures generally return `400 Bad Request` with field-specific details; authentication failures return `401 Unauthorized`; authenticated users without the required role or ownership return `403 Forbidden`; missing or hidden resources return `404 Not Found`. Service-level order errors may use a `detail` array, for example:

```json
{
  "detail": ["Only pending orders can be accepted."]
}
```

## Routes not exposed as API endpoints

The `payments` Django app is installed, but it has no URL patterns included in the root URL configuration, so this backend currently exposes no payment API endpoints. `payment_method` on an order records the selected method; it does not initiate a payment. Django Admin is mounted separately at `/admin/` and is not part of this REST API reference.
