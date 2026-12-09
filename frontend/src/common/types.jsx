/**
 * @typedef {"farmer" | "dealer" | "admin"} UserRole
 * @typedef {"pending" | "accepted" | "rejected" | "cancelled"} OrderStatus
 * @typedef {"Pending" | "Confirmed" | "Packed" | "Dispatched" | "In transit" | "Delivered" | "Cancelled" | "Failed"} DeliveryStatus
 * @typedef {"cash" | "mobile_money"} PaymentMethod
 * @typedef {"default" | "danger" | "success" | "custom"} ModalVariant
 */

/**
 * @typedef {Object} FarmerProfile
 * @property {string} location
 * @property {string} district
 * @property {PaymentMethod | ""} preferred_payment_method
 * @property {string | null} farm_size_acres
 * @property {string} main_crops
 */

/**
 * @typedef {Object} DealerProfile
 * @property {number} id
 * @property {string} business_name
 * @property {string} license_number
 * @property {string} location
 * @property {string} district
 * @property {string} description
 * @property {boolean} is_verified
 * @property {string | null} verified_at
 * @property {string | null} profile_picture
 */

/**
 * @typedef {Object} User
 * @property {number} id
 * @property {string} username
 * @property {string} email
 * @property {string} phone
 * @property {UserRole} role
 * @property {FarmerProfile | DealerProfile | Object} profile
 */

/**
 * @typedef {Object} DealerSummary
 * @property {number} id
 * @property {string} business_name
 * @property {string} location
 * @property {string} district
 * @property {string} [description]
 * @property {boolean} is_verified
 * @property {string | null} profile_picture
 */

/**
 * @typedef {Object} Category
 * @property {number} id
 * @property {string} name
 * @property {string} slug
 * @property {string} description
 */

/**
 * @typedef {Object} Product
 * @property {number} id
 * @property {string} name
 * @property {number} category
 * @property {string} category_name
 * @property {string} [description]
 * @property {string} unit
 * @property {string | null} image
 * @property {number} [listing_count]
 * @property {string} [min_price]
 * @property {string} [created_at]
 */

/**
 * @typedef {Object} Listing
 * @property {number} id
 * @property {Product} product
 * @property {DealerSummary} dealer
 * @property {string} price
 * @property {number} stock
 * @property {boolean} in_stock
 * @property {string} description
 * @property {string} location
 * @property {boolean} is_active
 * @property {boolean} is_premium
 * @property {string | null} premium_expires_at
 * @property {string} created_at
 * @property {string} updated_at
 */

/**
 * @typedef {Object} CartItem
 * @property {Listing} listing
 * @property {number} quantity
 */

/**
 * @typedef {Object} OrderItem
 * @property {number} id
 * @property {number} listing
 * @property {string} product_name
 * @property {number} quantity
 * @property {string} unit_price
 * @property {string} subtotal
 */

/**
 * @typedef {Object} Order
 * @property {number} id
 * @property {OrderStatus} status
 * @property {number} farmer
 * @property {string} farmer_name
 * @property {number} dealer
 * @property {string} dealer_name
 * @property {string} total_amount
 * @property {string} delivery_address
 * @property {string | null} delivery_latitude
 * @property {string | null} delivery_longitude
 * @property {PaymentMethod} payment_method
 * @property {string} notes
 * @property {OrderItem[]} items
 * @property {string} created_at
 * @property {string} updated_at
 */

/**
 * @typedef {Object} CheckoutPayload
 * @property {string} delivery_address
 * @property {number} [delivery_latitude]
 * @property {number} [delivery_longitude]
 * @property {PaymentMethod} [payment_method]
 * @property {string} [notes]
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

export const STORAGE_KEYS = {
  ACCESS: "agro_access_token",
  REFRESH: "agro_refresh_token",
  CART: "agro_cart_v1",
};

export const ORDER_STATUSES = /** @type {const} */ ([
  "pending",
  "accepted",
  "rejected",
  "cancelled",
]);
