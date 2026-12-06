import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { useAppContext } from "../../context/AppContext";

const ORDER_ITEMS = [
  { name: "Maize seed", quantity: 2, subtotal: 50000 },
  { name: "Organic fertilizer", quantity: 1, subtotal: 35000 },
];
const ORDER_TOTAL = ORDER_ITEMS.reduce((sum, item) => sum + item.subtotal, 0);

function Receipt({ method, transactionId }) {
  return (
    <div className="space-y-4">
      <p className="font-medium text-slate-700">Payment successful.</p>
      <dl className="grid gap-3 rounded-lg bg-slate-50 p-4 sm:grid-cols-2">
        <div>
          <dt className="text-sm text-slate-500">Payment method</dt>
          <dd className="font-semibold text-slate-900">{method}</dd>
        </div>
        <div>
          <dt className="text-sm text-slate-500">Reference</dt>
          <dd className="font-semibold text-slate-900">{transactionId}</dd>
        </div>
        <div>
          <dt className="text-sm text-slate-500">Amount</dt>
          <dd className="font-semibold text-slate-900">
            UGX {ORDER_TOTAL.toLocaleString("en-UG")}
          </dd>
        </div>
      </dl>
    </div>
  );
}

export default function CheckoutPayment() {
  const { openModal } = useAppContext();
  const [method, setMethod] = useState("Mobile money");
  const [processing, setProcessing] = useState(false);
  const [paid, setPaid] = useState(false);

  async function handlePay(event) {
    if (processing || paid) return;

    const triggerElement = event.currentTarget;
    setProcessing(true);
    await new Promise((resolve) => setTimeout(resolve, 650));

    const transactionId = `AG-${Date.now().toString(36).toUpperCase()}`;
    setPaid(true);
    toast.success("Payment successful.");
    openModal(
      <Receipt method={method} transactionId={transactionId} />,
      "Payment receipt",
      null,
      triggerElement
    );
    setProcessing(false);
  }

  return (
    <div className="page max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="m-0">Checkout</h1>
        <Link className="btn btn-secondary" to="/products">
          Back to marketplace
        </Link>
      </div>

      <section className="card">
        <h2 className="m-0 text-xl">Order summary</h2>
        <ul className="my-4 space-y-3">
          {ORDER_ITEMS.map((item) => (
            <li className="flex justify-between gap-4 text-sm" key={item.name}>
              <span className="text-slate-600">
                {item.name} × {item.quantity}
              </span>
              <span className="font-medium text-slate-900">
                UGX {item.subtotal.toLocaleString("en-UG")}
              </span>
            </li>
          ))}
        </ul>
        <div className="flex justify-between border-t border-slate-200 pt-4 text-lg font-semibold text-slate-900">
          <span>Total</span>
          <span>UGX {ORDER_TOTAL.toLocaleString("en-UG")}</span>
        </div>
      </section>

      <section className="card">
        <h2 className="m-0 text-xl">Payment method</h2>
        <fieldset className="mt-4 flex flex-wrap gap-3 border-0 p-0">
          <legend className="sr-only">Choose a payment method</legend>
          {["Mobile money", "Card"].map((option) => (
            <label
              className={`flex cursor-pointer items-center gap-2 rounded-lg border px-4 py-3 text-sm ${
                method === option
                  ? "border-slate-500 bg-slate-50 text-slate-900"
                  : "border-slate-200 text-slate-600"
              }`}
              key={option}
            >
              <input
                type="radio"
                name="payment-method"
                value={option}
                checked={method === option}
                onChange={() => setMethod(option)}
                className="accent-slate-700"
              />
              {option}
            </label>
          ))}
        </fieldset>

        <button
          className={`btn btn-primary mt-5 ${paid ? "cursor-not-allowed opacity-70" : ""}`}
          type="button"
          disabled={processing}
          aria-disabled={processing || paid}
          onClick={handlePay}
        >
          {processing ? "Processing..." : paid ? "Payment successful" : `Pay UGX ${ORDER_TOTAL.toLocaleString("en-UG")}`}
        </button>
      </section>
    </div>
  );
}
