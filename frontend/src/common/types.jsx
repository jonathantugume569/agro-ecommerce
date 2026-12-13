/**
 * @typedef {"FARMER" | "DEALER" | "ADMIN"} UserRole
 * @typedef {"PENDING" | "ACCEPTED" | "REJECTED" | "FULFILLED"} OrderItemStatus
 * @typedef {"DELIVERY" | "PICKUP"} FulfillmentType
 * @typedef {"PREPARING" | "IN_TRANSIT" | "DELIVERED" | "CANCELLED"} DeliveryStatus
 * @typedef {"CASH" | "MOMO"} PaymentType
 * @typedef {"PENDING" | "COMPLETED" | "FAILED" | "REFUNDED"} PaymentStatus
 * @typedef {"PENDING" | "APPROVED" | "REJECTED"} VerificationStatus
 * @typedef {"default" | "danger" | "success" | "custom"} ModalVariant
 */

/**
 * @typedef {Object} FarmerProfile
 * @property {number} id
 * @property {string} farm_name
 * @property {string | null} latitude
 * @property {string | null} longitude
 * @property {string} location_label
 */

/**
 * @typedef {Object} Dealership
 * @property {string} id
 * @property {string} name
 * @property {string} dealer_name
 * @property {string} description
 * @property {string} license_number
 * @property {string} registration_document
 * @property {string | null} logo
 * @property {string} latitude
 * @property {string} longitude
 * @property {string} location_label
 * @property {boolean} is_active
 * @property {VerificationStatus} verification_status
 * @property {string} verification_notes
 * @property {string} created_at
 */

/**
 * @typedef {Object} Verification
 * @property {string} id
 * @property {string} dealership
 * @property {string} dealership_name
 * @property {string} dealer_username
 * @property {string} license_number
 * @property {string} registration_document
 * @property {VerificationStatus} status
 * @property {string} admin_notes
 * @property {string} submitted_at
 * @property {string | null} reviewed_at
 */

/**
 * @typedef {Object} User
 * @property {string} id
 * @property {string} username
 * @property {string} email
 * @property {string} phone_number
 * @property {string} first_name
 * @property {string} last_name
 * @property {UserRole} role
 * @property {boolean | null} is_verified
 * @property {FarmerProfile | null} farmer_profile
 * @property {Dealership | null} dealership
 */

/**
 * @typedef {Object} SubCategory
 * @property {number} id
 * @property {string} name
 * @property {string} slug
 * @property {string} search_term
 * @property {string} icon_name
 */

/**
 * @typedef {Object} Category
 * @property {number} id
 * @property {string} name
 * @property {string} slug
 * @property {string} search_term
 * @property {string} icon_name
 * @property {number | null} parent
 * @property {SubCategory[]} subcategories
 */

/**
 * @typedef {Object} Product
 * @property {string} id
 * @property {string} dealership
 * @property {string} dealership_name
 * @property {string} dealership_latitude
 * @property {string} dealership_longitude
 * @property {string} dealership_location_label
 * @property {number} category
 * @property {string} category_name
 * @property {string} name
 * @property {string} description
 * @property {string} price
 * @property {string} unit
 * @property {number} stock_quantity
 * @property {string | null} image
 * @property {boolean} is_available
 * @property {string} created_at
 * @property {string} updated_at
 */

/**
 * @typedef {Object} CartItem
 * @property {Product} product
 * @property {number} quantity
 */

/**
 * @typedef {Object} PaymentMethod
 * @property {string} id
 * @property {PaymentType} method
 * @property {PaymentStatus} status
 * @property {string} payer_phone
 * @property {string} transaction_reference
 * @property {string | null} paid_at
 */

/**
 * @typedef {Object} Delivery
 * @property {string} id
 * @property {string} order_item
 * @property {DeliveryStatus} status
 * @property {string} pickup_latitude
 * @property {string} pickup_longitude
 * @property {string} pickup_label
 * @property {string} dropoff_latitude
 * @property {string} dropoff_longitude
 * @property {string} dropoff_label
 * @property {string | null} current_latitude
 * @property {string | null} current_longitude
 * @property {string} updated_at
 */

/**
 * @typedef {Object} OrderItem
 * @property {string} id
 * @property {string} order
 * @property {string} product
 * @property {string} product_name
 * @property {string} product_unit
 * @property {string | null} product_image
 * @property {string} dealership
 * @property {string} dealership_name
 * @property {string} dealership_latitude
 * @property {string} dealership_longitude
 * @property {FulfillmentType} fulfillment_type
 * @property {string} farmer_name
 * @property {string} farmer_phone
 * @property {number} quantity
 * @property {string} unit_price
 * @property {string} subtotal
 * @property {OrderItemStatus} status
 * @property {Delivery | null} delivery
 */

/**
 * @typedef {Object} Order
 * @property {string} id
 * @property {FulfillmentType} fulfillment_type
 * @property {boolean} has_tracking
 * @property {string} total_amount
 * @property {string} notes
 * @property {PaymentMethod} payment
 * @property {OrderItem[]} items
 * @property {string} created_at
 */

/**
 * @typedef {Object} CheckoutPayload
 * @property {PaymentType} payment_method
 * @property {string} [payer_phone]
 * @property {string} [transaction_reference]
 * @property {FulfillmentType} fulfillment_type
 * @property {string} [notes]
 * @property {number | string} [dropoff_latitude]
 * @property {number | string} [dropoff_longitude]
 * @property {string} [dropoff_label]
 */

/**
 * @typedef {Object} ModalConfig
 * @property {boolean} isOpen
 * @property {string} [title]
 * @property {string} [description]
 * @property {ModalVariant} [variant]
 * @property {string} [confirmText]
 * @property {string} [cancelText]
 * @property {"sm" | "md" | "lg" | "xl"} [size]
 * @property {import("react").ReactNode} [content]
 * @property {() => (void | Promise<void>)} [onConfirm]
 * @property {() => void} [onCancel]
 */

/**
 * @template T
 * @typedef {Object} PaginatedResponse
 * @property {number} count
 * @property {string | null} next
 * @property {string | null} previous
 * @property {T[]} results
 */

/**
 * @typedef {Object} AuthResponse
 * @property {string} access
 * @property {string} refresh
 * @property {User} user
 */

/**
 * @typedef {Object} PaymentUpdatePayload
 * @property {PaymentStatus} status
 * @property {string} transaction_reference
 */

/**
 * @typedef {Object} DeliveryUpdatePayload
 * @property {DeliveryStatus} status
 * @property {number | string | null} current_latitude
 * @property {number | string | null} current_longitude
 */

/**
 * A DRF list endpoint returns either a plain array or a paginated envelope.
 * @template T
 * @typedef {T[] | PaginatedResponse<T>} ApiList
 */

export const STORAGE_KEYS = {
  ACCESS: "agro_access_token",
  REFRESH: "agro_refresh_token",
  CART: "agro_cart_v2",
};

export const ORDER_ITEM_STATUSES = /** @type {const} */ ([
  "PENDING",
  "ACCEPTED",
  "REJECTED",
  "FULFILLED",
]);

export const DELIVERY_STATUSES = /** @type {const} */ ([
  "PREPARING",
  "IN_TRANSIT",
  "DELIVERED",
  "CANCELLED",
]);

export const PAYMENT_STATUSES = /** @type {const} */ ([
  "PENDING",
  "COMPLETED",
  "FAILED",
  "REFUNDED",
]);