import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeftIcon,
  MinusIcon,
  MoneyIcon,
  PackageIcon,
  PlusIcon,
  SealCheckIcon,
  ShoppingCartIcon,
  TrashIcon,
  WalletIcon,
} from "@phosphor-icons/react";
import { useApp } from "../contexts/appContext";

function CartPage() {
  const {
    user,
    openModal,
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

  const [deliveryAddress, setDeliveryAddress] = useState(
    () => user?.profile?.location || "",
  );
  const [paymentMethod, setPaymentMethod] = useState(
    () => user?.profile?.preferred_payment_method || "mobile_money",
  );
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleCheckout = async (e) => {
    e.preventDefault();

    if (!user) {
      notify.info("Please sign in to complete your order.");
      openModal({ type: "login" });
      return;
    }

    if (!deliveryAddress.trim()) {
      notify.warning("Please enter a delivery address.");
      return;
    }

    setIsSubmitting(true);
    try {
      await placeOrder({
        delivery_address: deliveryAddress.trim(),
        payment_method: paymentMethod,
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
      <section className="surface-container m-4 flex flex-col items-center justify-center gap-4 p-10 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 text-gray-400">
          <ShoppingCartIcon size={28} />
        </div>
        <div>
          <h3>Your cart is empty</h3>
          <p className="mt-1 text-sm text-gray-500">
            Browse agricultural inputs and add listings from verified dealers.
          </p>
        </div>
        <Link to="/" className="btn-primary">
          <ArrowLeftIcon size={16} weight="bold" />
          <span>Continue Shopping</span>
        </Link>
      </section>
    );
  }

  return (
    <section className="m-4 grid grid-cols-1 items-start gap-4 md:grid-cols-3">
      {/* Left 2 Columns: Cart Items */}
      <div className="surface-container flex flex-col gap-4 p-4 md:col-span-2">
        <div className="flex items-center justify-between border-b border-gray-200 pb-3">
          <div>
            <h2>Items</h2>
          </div>

          <button
            type="button"
            onClick={clearCart}
            className="btn-text text-red-600!"
          >
            <TrashIcon size={15} />
            <span>Clear all</span>
          </button>
        </div>

        <div className="flex flex-col gap-2">
          {cart.map(({ listing, quantity }) => {
            const { product, dealer } = listing;
            const unitPrice = parseFloat(listing.price) || 0;
            const subtotal = unitPrice * quantity;

            return (
              <article
                key={listing.id}
                className="flex flex-col gap-4 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between bg-slate-100 rounded-xl p-4!"
              >
                {/* Product Thumbnail & Meta */}
                <div class="flex items-center">
                  <div className="flex flex-1 items-start gap-3.5">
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

                      <div className="mt-0.5 flex items-center gap-1 font-serif text-xs normal-case text-gray-600">
                        <span className="truncate">{dealer.business_name}</span>
                        {dealer.is_verified && (
                          <SealCheckIcon
                            size={13}
                            weight="fill"
                            className="shrink-0 text-green-600"
                          />
                        )}
                      </div>

                      {/* <div className="mt-1 flex items-center gap-1 text-xs text-gray-400">
                      <MapPinIcon size={12} />
                      <span>
                        {listing.location || dealer.district} · {listing.stock}{" "}
                        available
                      </span>
                    </div> */}
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Remove item"
                    onClick={() => removeFromCart(listing.id)}
                    className="btn-text text-red-600!"
                  >
                    <TrashIcon size={16} />
                  </button>
                </div>

                {/* Quantity Controls, Subtotal & Remove */}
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
                          updateCartQuantity(listing.id, quantity - 1)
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
                        disabled={quantity >= listing.stock}
                        onClick={() =>
                          updateCartQuantity(listing.id, quantity + 1)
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
        <h3 className="border-b border-gray-200 pb-3">Checkout</h3>

        {/* Delivery Address */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="delivery_address">Delivery Address</label>
          <input
            id="delivery_address"
            type="text"
            required
            value={deliveryAddress}
            onChange={(e) => setDeliveryAddress(e.target.value)}
            placeholder="e.g. Plot 14, Bombo Road, Kampala"
          />
        </div>

        {/* Payment Method */}
        {/* <div className="flex flex-col gap-1.5">
          <label>Payment Method</label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setPaymentMethod("mobile_money")}
              className={
                paymentMethod === "mobile_money"
                  ? "btn-primary justify-center"
                  : "btn-secondary justify-center"
              }
            >
              <WalletIcon size={16} />
              <span>Mobile Money</span>
            </button>

            <button
              type="button"
              onClick={() => setPaymentMethod("cash")}
              className={
                paymentMethod === "cash"
                  ? "btn-primary justify-center"
                  : "btn-secondary justify-center"
              }
            >
              <MoneyIcon size={16} />
              <span>Cash on Delivery</span>
            </button>
          </div>
        </div> */}

        {/* Order Notes */}
        <div className="flex flex-col gap-1.5">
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
        <div className="flex flex-col gap-1.5 text-sm">
          <div className="flex items-center justify-between text-gray-600">
            <span>Items ({cartCount})</span>
            <span>UGX {cartTotal.toLocaleString()}</span>
          </div>
          <div className="flex items-center justify-between pt-1 text-base font-bold text-gray-900">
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
