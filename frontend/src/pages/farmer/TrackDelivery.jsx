
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { confirmReceipt, getDelivery } from "../../api/deliveryApi";
import DeliveryTimeline from "../../components/delivery/DeliveryTimeline";

export default function TrackDelivery() {
  const { orderId } = useParams();

  const [delivery, setDelivery] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;

    getDelivery(orderId)
      .then((data) => {
        if (active) setDelivery(data);
      })
      .catch((err) => {
        if (active) {
          setError(
            err.response?.data?.detail || "Failed to load delivery."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [orderId]);

  const handleConfirm = async () => {
    setConfirming(true);
    setError("");
    setSuccess("");

    try {
      const updated = await confirmReceipt(orderId);
      setDelivery(updated);
      setSuccess("You have successfully confirmed receipt of this order.");
    } catch (err) {
      setError(
        err.response?.data?.status ||
        err.response?.data?.detail ||
        "Could not confirm receipt."
      );
    } finally {
      setConfirming(false);
    }
  };

  if (loading) return <p>Loading delivery...</p>;

  if (error && !delivery) return <p>{error}</p>;

  if (!delivery) return <p>Delivery not found.</p>;

  const canConfirm =
    delivery.status === "Delivered" &&
    !delivery.receipt_confirmed;

  return (
    <div className="page">
      <h2>Order #{delivery.order} Delivery</h2>

      <p>
        Current status: <strong>{delivery.status}</strong>
      </p>

      {error && (
        <div className="alert alert-error">
          {error}
        </div>
      )}

      {success && (
        <div className="alert alert-success">
          {success}
        </div>
      )}

      {/* Farmer confirms receipt only after delivery */}
      {canConfirm && (
        <div className="btn-row">
          <button
            className="btn btn-primary"
            onClick={handleConfirm}
            disabled={confirming}
          >
            {confirming ? "Confirming..." : "Confirm Receipt"}
          </button>
        </div>
      )}

      {/* Confirmation message */}
      {delivery.receipt_confirmed && (
        <div className="alert alert-success">
          You have confirmed receipt of this order.
        </div>
      )}

      <h3>Tracking History</h3>

      <DeliveryTimeline updates={delivery.updates} />
    </div>
  );
}
