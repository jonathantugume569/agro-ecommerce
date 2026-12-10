import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeftIcon,
  MapPinIcon,
  MinusIcon,
  PackageIcon,
  PlusIcon,
  SealCheckIcon,
  ShoppingCartIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import AgroMap from "../components/map";
import AuthModal from "../components/authModal";
import { useApp } from "../contexts/appContext";

function CartPage() {
  const {
    user,
    openModal,
    closeModal,
    cart,
    cartCount,
    cartTotal,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    placeOrder,
    notify,
  } = useApp();

  const navigate = useNavigate();

  const [deliveryLocation, setDeliveryLocation] = useState(() =>
    user?.farmer_profile?.latitude != null &&
    user?.farmer_profile?.longitude != null
      ? {
          address:
            user.farmer_profile.location_label ||
            `${user.farmer_profile.latitude}, ${user.farmer_profile.longitude}`,
          latitude: user.farmer_profile.latitude,
          longitude: user.farmer_profile.longitude,
        }
      : null,
  );
  const draftLocationRef = useRef(deliveryLocation);

  const [fulfillmentType, setFulfillmentType] = useState("DELIVERY");
  const [paymentMethod, setPaymentMethod] = useState("MOMO");
  const [payerPhone, setPayerPhone] = useState(() => user?.phone_number || "");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleOpenMapPicker = () => {
    draftLocationRef.current = deliveryLocation;

    openModal({
      title: "Select Delivery Location",
      description:
        "Tap on the map to choose where your order should be delivered.",
      size: "lg",
      confirmText: "Use Selected Location",
      cancelText: "Cancel",
      content: (
        <AgroMap
          mode="select"
          selectedLocation={deliveryLocation}
          onSelect={(loc) => {
            draftLocationRef.current = loc;
          }}
        />
      ),
      onConfirm: () => {
        if (!draftLocationRef.current) {
          notify.warning("Please tap a location on the map first.");
          throw new Error("No location selected");
        }
        setDeliveryLocation(draftLocationRef.current);
      },
    });
  };

  const handleCheckout = async (e) => {
    e.preventDefault();

    if (!user) {
      notify.info("Please sign in as a farmer to complete your order.");
      openModal({
        title: "Sign in to checkout",
        description: "Sign in or create a farmer account to place your order.",
        content: <AuthModal onSuccess={closeModal} />,
      });
      return;
    }

    if (
      fulfillmentType === "DELIVERY" &&
      (deliveryLocation?.latitude == null ||
        deliveryLocation?.longitude == null)
    ) {
      notify.warning("Please select a delivery location on the map.");
      return;
    }

    setIsSubmitting(true);
    try {
      await placeOrder({
        fulfillment_type: fulfillmentType,
        payment_method: paymentMethod,
        ...(paymentMethod === "MOMO" && payerPhone.trim()
          ? { payer_phone: payerPhone.trim() }
          : {}),
        ...(fulfillmentType === "DELIVERY" && deliveryLocation
          ? {
              dropoff_latitude: deliveryLocation.latitude,
              dropoff_longitude: deliveryLocation.longitude,
              dropoff_label: deliveryLocation.address || "",
            }
          : {}),
        notes: notes.trim(),
      });
      navigate("/dashboard/orders");
    } catch {
      // Error toast is handled by placeOrder via notify.promise
    } finally {
      setIsSubmitting(false);
    }
  };

  if (cart.length === 0) {
    return (
      <section className="surface-container m-4 flex flex-col items-center justify-center gap-4 p-8 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 text-gray-400">
          <ShoppingCartIcon size={28} />
        </div>
        <div>
          <h3>Your cart is empty</h3>
          <p className="mt-2 text-sm text-gray-500">
            Browse agricultural inputs and add products from verified dealers.
          </p>
        </div>
        <Link to="/">
          <button type="button" className="btn-primary">
            <ArrowLeftIcon size={16} weight="bold" />
            <span>Continue Shopping</span>
          </button>
        </Link>
      </section>
    );
  }

  return (
    <section className="m-4 grid grid-cols-1 items-start gap-4 md:grid-cols-3">
      {/* Left 2 Columns: Cart Items */}
      <div className="surface-container flex flex-col gap-4 p-4 md:col-span-2">
        <div className="flex items-center justify-between border-b border-gray-200 pb-4">
          <div>
            <h3>Items</h3>
          </div>

          <button
            type="button"
            onClick={clearCart}
            className="btn-text text-red-600!"
          >
            <TrashIcon size={16} />
            <span>Clear all</span>
          </button>
        </div>

        <div className="flex flex-col gap-2">
          {cart.map(({ product, quantity }) => {
            if (!product) return null;
            const unitPrice = parseFloat(product.price) || 0;
            const subtotal = unitPrice * quantity;

            return (
              <article
                key={product.id}
                className="flex flex-col gap-4 rounded-xl bg-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                {/* Product Thumbnail & Meta */}
                <div className="flex items-center gap-4">
                  <div className="flex flex-1 items-start gap-4">
                    <Link
                      to={`/products/${product.id}`}
                      className="h-20 w-24 shrink-0 overflow-hidden rounded-xl border border-gray-100 bg-gray-100"
                    >
                      {product.image ? (
                        <img
                          src={product.image}
                          alt={product.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-gray-400">
                          <PackageIcon size={26} />
                        </div>
                      )}
                    </Link>

                    <div className="min-w-0">
                      <div className="text-lg font-bold text-green-600">
                        UGX {unitPrice.toLocaleString()}
                        <span className="text-xs font-normal text-gray-500">
                          {" "}
                          / {product.unit}
                        </span>
                      </div>

                      <Link
                        to={`/products/${product.id}`}
                        className="line-clamp-1 font-semibold text-gray-900 hover:text-green-700"
                      >
                        {product.name}
                      </Link>

                      <div className="mt-2 flex items-center gap-2 text-xs normal-case text-gray-600">
                        <span className="truncate">
                          {product.dealership_name}
                        </span>
                        <SealCheckIcon
                          size={14}
                          weight="fill"
                          className="shrink-0 text-green-600"
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    aria-label="Remove item"
                    onClick={() => removeFromCart(product.id)}
                    className="btn-text text-red-600!"
                  >
                    <TrashIcon size={16} />
                  </button>
                </div>

                {/* Quantity Controls & Subtotal */}
                <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                  <span className="text-sm font-bold text-gray-900">
                    Subtotal: UGX {subtotal.toLocaleString()}
                  </span>

                  <div className="flex items-center gap-2">
                    <div className="inline-flex items-center rounded-full border border-gray-200 bg-white p-2">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() =>
                          updateCartQuantity(product.id, quantity - 1)
                        }
                        className="btn-text rounded-full!"
                      >
                        <MinusIcon size={14} weight="bold" />
                      </button>

                      <span className="min-w-8 text-center text-sm font-semibold text-gray-900">
                        {quantity}
                      </span>

                      <button
                        type="button"
                        aria-label="Increase quantity"
                        disabled={quantity >= product.stock_quantity}
                        onClick={() =>
                          updateCartQuantity(product.id, quantity + 1)
                        }
                        className="btn-text rounded-full! disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <PlusIcon size={14} weight="bold" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Right Column: Checkout */}
      <form
        onSubmit={handleCheckout}
        className="surface-container flex flex-col gap-4 p-4"
      >
        <h3 className="border-b border-gray-200 pb-4">Checkout</h3>

        {/* Fulfillment Type */}
        <div className="flex flex-col gap-2">
          <label>Fulfillment</label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setFulfillmentType("DELIVERY")}
              className={
                fulfillmentType === "DELIVERY"
                  ? "btn-primary justify-center"
                  : "btn-secondary justify-center"
              }
            >
              <span>Delivery</span>
            </button>
            <button
              type="button"
              onClick={() => setFulfillmentType("PICKUP")}
              className={
                fulfillmentType === "PICKUP"
                  ? "btn-primary justify-center"
                  : "btn-secondary justify-center"
              }
            >
              <span>Self Pickup</span>
            </button>
          </div>
        </div>

        {/* Delivery Location (Select on Map - hidden for Self Pickup) */}
        {fulfillmentType === "DELIVERY" && (
          <div className="flex flex-col gap-2">
            <label>Delivery Location</label>

            {deliveryLocation ? (
              <div className="flex flex-col gap-2 rounded-xl border border-gray-200 bg-slate-100 p-4">
                <div className="flex items-start gap-2">
                  <MapPinIcon
                    size={18}
                    weight="fill"
                    className="shrink-0 text-green-600"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-gray-900">
                      {deliveryLocation.address}
                    </p>
                    {deliveryLocation.latitude != null &&
                      deliveryLocation.longitude != null && (
                        <p className="text-xs text-gray-500">
                          {deliveryLocation.latitude},{" "}
                          {deliveryLocation.longitude}
                        </p>
                      )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleOpenMapPicker}
                  className="btn-secondary w-full justify-center"
                >
                  <MapPinIcon size={16} />
                  <span>Change on Map</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleOpenMapPicker}
                className="btn-secondary w-full justify-center"
              >
                <MapPinIcon size={16} />
                <span>Select on Map</span>
              </button>
            )}
          </div>
        )}

        {/* Payment Method */}
        <div className="flex flex-col gap-2">
          <label>Payment Method</label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setPaymentMethod("MOMO")}
              className={
                paymentMethod === "MOMO"
                  ? "btn-primary justify-center"
                  : "btn-secondary justify-center"
              }
            >
              <span>Mobile Money</span>
            </button>
            <button
              type="button"
              onClick={() => setPaymentMethod("CASH")}
              className={
                paymentMethod === "CASH"
                  ? "btn-primary justify-center"
                  : "btn-secondary justify-center"
              }
            >
              <span>Cash</span>
            </button>
          </div>
        </div>

        {paymentMethod === "MOMO" && (
          <div className="flex flex-col gap-2">
            <label htmlFor="payer_phone">MoMo Phone Number</label>
            <input
              id="payer_phone"
              type="tel"
              value={payerPhone}
              onChange={(e) => setPayerPhone(e.target.value)}
              placeholder="+2567..."
            />
          </div>
        )}

        {/* Order Notes */}
        <div className="flex flex-col gap-2">
          <label htmlFor="order_notes">Notes (Optional)</label>
          <textarea
            id="order_notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Delivery instructions or preferred contact time..."
          />
        </div>

        <hr className="border-gray-200" />

        {/* Totals */}
        <div className="flex flex-col gap-2 text-sm">
          <div className="flex items-center justify-between text-gray-600">
            <span>Items ({cartCount})</span>
            <span>UGX {cartTotal.toLocaleString()}</span>
          </div>
          <div className="flex items-center justify-between pt-2 text-base font-bold text-gray-900">
            <span>Total</span>
            <span className="text-xl text-green-600">
              UGX {cartTotal.toLocaleString()}
            </span>
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="btn-primary w-full justify-center disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span>{isSubmitting ? "Placing Order..." : "Place Order"}</span>
        </button>
      </form>
    </section>
  );
}

export default CartPage;
