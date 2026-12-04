import { lazy, Suspense, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { placeOrders } from "../../api/ordersApi";
import { updateProfile } from "../../api/accountsApi";
import OrderSummary from "../../components/orders/OrderSummary";
import { useAppContext } from "../../context/AppContext";
import useAuth from "../../hooks/useAuth";
import useCart from "../../hooks/useCart";
import { getErrorMessage } from "../../utils/formatters";

const DeliveryLocationPicker = lazy(
  () => import("../../components/orders/DeliveryLocationPicker")
);

function MobileMoneyInstructions() {
  const { closeModal } = useAppContext();

  return (
    <div className="space-y-4">
      <p className="font-medium text-slate-800">
        Complete the mobile-money approval on your phone. Enter your PIN only on
        your provider's secure prompt. If an approval request is waiting, dial
        *165#, choose <strong>Approvals</strong>, then select and approve it.
      </p>
      <p className="text-sm text-slate-600">
        This site records your selected payment method but does not send or
        verify a mobile-money payment request. Never share your PIN.
      </p>
      <button type="button" className="btn btn-primary" onClick={closeModal}>
        Continue to my orders
      </button>
    </div>
  );
}

export default function Checkout() {
  const { items, clearCart, hasUnavailable } = useCart();
  const { user, refreshUser } = useAuth();
  const { openModal } = useAppContext();
  const navigate = useNavigate();

  const [savedPaymentMethod, setSavedPaymentMethod] = useState(
    user?.profile?.preferred_payment_method || ""
  );
  const [address, setAddress] = useState(
    user?.profile?.location || user?.profile?.district || ""
  );
  const [deliveryLocation, setDeliveryLocation] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState(savedPaymentMethod);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (items.length === 0) {
    return (
      <div className="page">
        <h1>Checkout</h1>
        <p className="muted">Your cart is empty.</p>
        <Link className="btn btn-primary" to="/products">Browse products</Link>
      </div>
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!address.trim()) {
      setError("Please enter a delivery address.");
      return;
    }
    if (!paymentMethod) {
      setError("Choose cash or mobile money to continue.");
      return;
    }
    if (hasUnavailable) {
      setError("Remove unavailable items from your cart before placing the order.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      if (paymentMethod !== savedPaymentMethod) {
        await updateProfile({ preferred_payment_method: paymentMethod });
        await refreshUser();
        setSavedPaymentMethod(paymentMethod);
      }

      const orders = await placeOrders({
        items: items.map((item) => ({
          listing: item.listingId,
          quantity: item.quantity,
        })),
        delivery_address: address.trim(),
        delivery_latitude: deliveryLocation ? Number(deliveryLocation.latitude) : null,
        delivery_longitude: deliveryLocation ? Number(deliveryLocation.longitude) : null,
        payment_method: paymentMethod,
        notes: notes.trim(),
        expected_total: items
          .reduce((total, item) => total + item.quantity * Number(item.price), 0)
          .toFixed(2),
      });

      clearCart();
      const orderState = { placed: orders.length };
      if (paymentMethod === "mobile_money") {
        openModal(
          <MobileMoneyInstructions />,
          "Mobile-money payment",
          () => navigate("/orders", { state: orderState })
        );
      } else {
        navigate("/orders", { state: orderState });
      }
    } catch (err) {
      setError(getErrorMessage(err, "Could not place your order."));
    } finally {
      setSubmitting(false);
    }
  }

  const availableItems = items.filter((item) => !item.unavailable);

  return (
    <div className="page">
      <h1>Checkout</h1>
      <div className="cart-layout">
        <form className="card" onSubmit={handleSubmit}>
          <h2>Delivery details</h2>
          {error && <div className="alert alert-error">{error}</div>}
          {hasUnavailable && (
            <div className="alert alert-error">
              Remove unavailable items from your cart before placing the order.
            </div>
          )}

          <div className="form-field">
            <label htmlFor="address">Delivery address <span className="req">*</span></label>
            <input
              id="address"
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              placeholder="Village / town, district"
              required
            />
          </div>

          <div className="form-field">
            <p className="mb-2 font-semibold text-slate-800">
              Delivery point on the map (optional)
            </p>
            <Suspense fallback={<p>Loading map...</p>}>
              <DeliveryLocationPicker
                value={deliveryLocation}
                onChange={setDeliveryLocation}
              />
            </Suspense>
          </div>

          <fieldset className="form-field border-0 p-0">
            <legend className="mb-2 font-semibold text-slate-800">
              Payment method <span className="req">*</span>
            </legend>
            <div className="flex flex-wrap gap-3">
              {[
                { value: "cash", label: "Cash" },
                { value: "mobile_money", label: "Mobile money" },
              ].map((method) => (
                <label
                  className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-4 py-3"
                  key={method.value}
                >
                  <input
                    type="radio"
                    name="payment-method"
                    value={method.value}
                    checked={paymentMethod === method.value}
                    onChange={() => setPaymentMethod(method.value)}
                    required
                  />
                  {method.label}
                </label>
              ))}
            </div>
            <p className="mt-2 text-sm text-slate-600">
              Your choice is saved for future checkouts. Mobile-money payment
              instructions appear after the order is placed.
            </p>
          </fieldset>

          <div className="form-field">
            <label htmlFor="notes">Notes for the dealer (optional)</label>
            <textarea
              id="notes"
              rows={3}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
            />
          </div>

          <div className="btn-row">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || hasUnavailable}
            >
              {submitting ? "Placing order..." : "Place order"}
            </button>
            <Link className="btn btn-secondary" to="/cart">Back to cart</Link>
          </div>
        </form>

        <OrderSummary items={availableItems} />
      </div>
    </div>
  );
}
