import {
  ArrowClockwiseIcon,
  CheckCircleIcon,
  ClipboardTextIcon,
  MapPinIcon,
  PackageIcon,
  SealCheckIcon,
  ShieldCheckIcon,
  StorefrontIcon,
  TruckIcon,
  XCircleIcon,
} from "@phosphor-icons/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import AgroMap from "../components/map";
import AuthModal from "../components/authModal";
import { useApp } from "../contexts/appContext";
import {
  approveVerification,
  createDealership,
  fetchDeliveries,
  fetchVerifications,
  rejectVerification,
} from "../services/requests";

const asList = (value) =>
  Array.isArray(value) ? value : value?.results || [];

const statusClass = (status) => {
  if (["APPROVED", "FULFILLED", "DELIVERED", "COMPLETED"].includes(status)) {
    return "bg-emerald-100 text-emerald-800";
  }
  if (["REJECTED", "FAILED", "CANCELLED"].includes(status)) {
    return "bg-rose-100 text-rose-800";
  }
  if (["ACCEPTED", "IN_TRANSIT"].includes(status)) {
    return "bg-sky-100 text-sky-800";
  }
  return "bg-amber-100 text-amber-800";
};

function StatusPill({ status }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(status)}`}>
      {(status || "UNKNOWN").replaceAll("_", " ")}
    </span>
  );
}

function PaymentUpdateForm({ order, onSave }) {
  const [status, setStatus] = useState(order.payment?.status || "PENDING");
  const [reference, setReference] = useState(
    order.payment?.transaction_reference || "",
  );
  const [saving, setSaving] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await onSave(order.id, {
        status,
        transaction_reference: reference.trim(),
      });
    } catch {
      // The payment action reports API errors through the app toast.
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
        Payment status
        <select value={status} onChange={(event) => setStatus(event.target.value)}>
          {["PENDING", "COMPLETED", "FAILED", "REFUNDED"].map((item) => (
            <option key={item} value={item}>{item.replaceAll("_", " ")}</option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
        Transaction / receipt reference
        <input value={reference} onChange={(event) => setReference(event.target.value)} />
      </label>
      <button type="submit" disabled={saving} className="btn-primary justify-center">
        {saving ? "Saving..." : "Save payment update"}
      </button>
    </form>
  );
}

function DeliveryCard({ delivery, item, user, onUpdate }) {
  const [status, setStatus] = useState(delivery.status);
  const [latitude, setLatitude] = useState(delivery.current_latitude || "");
  const [longitude, setLongitude] = useState(delivery.current_longitude || "");
  const [saving, setSaving] = useState(false);
  const isDealer = user.role === "DEALER";
  const markerPoints = [
    {
      id: `${delivery.id}-pickup`,
      lat: delivery.pickup_latitude,
      lng: delivery.pickup_longitude,
      label: `Pickup · ${delivery.pickup_label || "Dealership"}`,
    },
    ...(delivery.current_latitude != null && delivery.current_longitude != null
      ? [{
          id: `${delivery.id}-current`,
          lat: delivery.current_latitude,
          lng: delivery.current_longitude,
          label: "Current delivery location",
        }]
      : []),
    {
      id: `${delivery.id}-dropoff`,
      lat: delivery.dropoff_latitude,
      lng: delivery.dropoff_longitude,
      label: `Drop-off · ${delivery.dropoff_label || "Destination"}`,
    },
  ].filter((marker) => Number.isFinite(Number(marker.lat)) && Number.isFinite(Number(marker.lng)));

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await onUpdate(delivery.id, {
        status,
        current_latitude: latitude === "" ? null : latitude,
        current_longitude: longitude === "" ? null : longitude,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <article className="surface-card flex flex-col gap-4 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg">{item?.product_name || "Order delivery"}</h3>
          <p className="mt-1 text-sm text-slate-600">
            {isDealer ? `Order for ${item?.farmer_name || "farmer"}` : item?.dealership_name || "Your dealership"}
            {item ? ` · ${item.quantity} ${item.product_unit || "items"}` : ""}
          </p>
        </div>
        <StatusPill status={delivery.status} />
      </div>

      <AgroMap mode="view" markers={markerPoints} heightClass="h-64" />

      <div className="flex items-start gap-2 rounded-xl bg-slate-100 p-3 text-sm text-slate-600">
        <MapPinIcon size={17} className="mt-0.5 shrink-0" />
        <span>
          Destination: {delivery.dropoff_label || "Saved delivery location"}
          <span className="mt-1 block text-xs text-slate-500">
            Last updated {delivery.updated_at ? new Date(delivery.updated_at).toLocaleString() : "—"}
          </span>
        </span>
      </div>

      {isDealer && (
        <form onSubmit={submit} className="grid grid-cols-1 items-end gap-3 sm:grid-cols-4">
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
            Status
            <select value={status} onChange={(event) => setStatus(event.target.value)}>
              {["PREPARING", "IN_TRANSIT", "DELIVERED", "CANCELLED"].map((value) => (
                <option key={value} value={value}>{value.replaceAll("_", " ")}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
            Current latitude
            <input type="number" step="any" value={latitude} onChange={(event) => setLatitude(event.target.value)} />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
            Current longitude
            <input type="number" step="any" value={longitude} onChange={(event) => setLongitude(event.target.value)} />
          </label>
          <button type="submit" disabled={saving} className="btn-primary justify-center">
            {saving ? "Updating..." : "Update tracking"}
          </button>
        </form>
      )}
    </article>
  );
}

function DashboardPage() {
  const {
    user,
    isInitializing,
    orders,
    dealerOrderItems,
    refreshOrders,
    refreshMe,
    handleAcceptOrderItem,
    handleRejectOrderItem,
    handleFulfillOrderItem,
    handleUpdateDelivery,
    confirmPayment,
    openModal,
    closeModal,
    notify,
  } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const [deliveries, setDeliveries] = useState([]);
  const [verifications, setVerifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [adminNotes, setAdminNotes] = useState({});
  const [dealershipForm, setDealershipForm] = useState({
    name: "",
    description: "",
    license_number: "",
    latitude: "",
    longitude: "",
    location_label: "",
  });
  const [registrationDocument, setRegistrationDocument] = useState(null);
  const [logo, setLogo] = useState(null);
  const [creatingDealership, setCreatingDealership] = useState(false);
  const mapDraftRef = useRef(null);

  const section = location.pathname.replace(/^\/dashboard\/?/, "") || "overview";
  const allowedSections = useMemo(() => {
    if (!user) return [];
    if (user.role === "FARMER") return ["overview", "orders", "deliveries"];
    if (user.role === "DEALER") return ["overview", "orders", "deliveries", "verification"];
    return ["overview", "verification"];
  }, [user]);
  const activeSection = allowedSections.includes(section) ? section : "overview";

  const loadDashboard = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setLoadError("");
    try {
      const tasks = [
        fetchDeliveries().then((result) => setDeliveries(asList(result))),
      ];
      if (user.role === "FARMER" || (user.role === "DEALER" && user.is_verified)) {
        tasks.push(refreshOrders(user));
      }
      if (user.role === "ADMIN" || user.role === "DEALER") {
        tasks.push(
          fetchVerifications().then((result) => setVerifications(asList(result))),
        );
      }
      await Promise.all(tasks);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not load dashboard data.";
      setLoadError(message);
      notify.error("Dashboard could not be loaded", message);
    } finally {
      setLoading(false);
    }
  }, [notify, refreshOrders, user]);

  useEffect(() => {
    if (user) loadDashboard();
  }, [loadDashboard, user]);

  useEffect(() => {
    if (section !== activeSection) navigate(`/dashboard/${activeSection === "overview" ? "" : activeSection}`, { replace: true });
  }, [activeSection, navigate, section]);

  if (isInitializing) {
    return <div className="mx-4 my-8 rounded-2xl bg-white p-8 text-slate-600">Preparing your account...</div>;
  }

  if (!user) {
    return (
      <section className="mx-4 my-8 flex min-h-72 flex-col items-center justify-center gap-4 rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <ShieldCheckIcon size={36} className="text-slate-500" />
        <div>
          <h2 className="text-xl">Sign in to your dashboard</h2>
          <p className="mt-2 text-sm text-slate-600">Orders, delivery tracking and account verification are available after sign in.</p>
        </div>
        <button
          type="button"
          className="btn-primary"
          onClick={() => openModal({
            title: "Welcome to AgroEcom",
            description: "Sign in or create an account to continue.",
            content: <AuthModal onSuccess={closeModal} />,
          })}
        >
          Sign in or create account
        </button>
      </section>
    );
  }

  const navigation = [
    { to: "/dashboard", label: "Overview", icon: <ClipboardTextIcon size={17} />, section: "overview" },
    ...(user.role !== "ADMIN" ? [{ to: "/dashboard/orders", label: "Orders", icon: <PackageIcon size={17} />, section: "orders" }] : []),
    ...(user.role !== "ADMIN" ? [{ to: "/dashboard/deliveries", label: "Deliveries", icon: <TruckIcon size={17} />, section: "deliveries" }] : []),
    ...(["ADMIN", "DEALER"].includes(user.role) ? [{ to: "/dashboard/verification", label: "Verification", icon: <ShieldCheckIcon size={17} />, section: "verification" }] : []),
  ];

  const orderItems = user.role === "FARMER"
    ? orders.flatMap((order) => order.items || [])
    : dealerOrderItems;
  const allOrders = user.role === "FARMER" ? orders : dealerOrderItems;
  const relatedDeliveryItem = (delivery) => orderItems.find((item) => item.id === delivery.order_item);

  const handleCreateDealership = async (event) => {
    event.preventDefault();
    if (!registrationDocument) {
      notify.warning("Upload your dealership registration document.");
      return;
    }
    const body = new FormData();
    Object.entries(dealershipForm).forEach(([key, value]) => body.append(key, value));
    body.append("registration_document", registrationDocument);
    if (logo) body.append("logo", logo);
    setCreatingDealership(true);
    try {
      await createDealership(body);
      notify.success("Dealership submitted for verification.");
      await refreshMe();
      await loadDashboard();
    } catch (error) {
      notify.error("Could not submit dealership", error instanceof Error ? error.message : undefined);
    } finally {
      setCreatingDealership(false);
    }
  };

  const selectDealershipLocation = () => {
    mapDraftRef.current = dealershipForm.latitude
      ? {
          latitude: Number(dealershipForm.latitude),
          longitude: Number(dealershipForm.longitude),
          address: dealershipForm.location_label,
        }
      : null;
    openModal({
      title: "Set dealership location",
      description: "Choose your dealership location on the map.",
      size: "lg",
      confirmText: "Use this location",
      content: (
        <AgroMap
          mode="select"
          selectedLocation={mapDraftRef.current}
          onSelect={(value) => { mapDraftRef.current = value; }}
        />
      ),
      onConfirm: () => {
        if (!mapDraftRef.current) {
          notify.warning("Select a point on the map first.");
          throw new Error("No dealership location selected.");
        }
        setDealershipForm((current) => ({
          ...current,
          latitude: String(mapDraftRef.current.latitude),
          longitude: String(mapDraftRef.current.longitude),
          location_label: mapDraftRef.current.address || "",
        }));
      },
    });
  };

  const openPaymentForm = (order) => {
    openModal({
      title: `Payment · ${order.id.slice(0, 8)}`,
      description: "Record the payment status and any receipt or transaction reference.",
      content: <PaymentUpdateForm order={order} onSave={async (id, body) => {
        await confirmPayment(id, body);
        closeModal();
      }} />,
    });
  };

  const actOnItem = async (action, itemId) => {
    try {
      await action(itemId);
      await loadDashboard();
    } catch {
      // The context action reports the API error.
    }
  };

  const updateDelivery = async (id, body) => {
    try {
      await handleUpdateDelivery(id, body);
      await loadDashboard();
    } catch {
      // The context action reports the API error.
    }
  };

  const reviewVerification = async (verification, action) => {
    const notes = adminNotes[verification.id] || "";
    if (action === "reject" && !notes.trim()) {
      notify.warning("Add a reason before rejecting a verification.");
      return;
    }
    try {
      await (action === "approve"
        ? approveVerification(verification.id, notes)
        : rejectVerification(verification.id, notes));
      notify.success(action === "approve" ? "Dealership approved." : "Verification rejected.");
      await loadDashboard();
    } catch (error) {
      notify.error("Could not update verification", error instanceof Error ? error.message : undefined);
    }
  };

  const pageTitle = {
    overview: "Overview",
    orders: "Orders",
    deliveries: "Deliveries",
    verification: user.role === "ADMIN" ? "Verification queue" : "Dealership verification",
  }[activeSection];

  return (
    <section className="mx-4 my-6 grid min-h-[70vh] grid-cols-1 gap-5 lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="surface-card flex flex-col gap-5 p-4">
        <div className="border-b border-slate-200 pb-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Workspace</p>
          <h2 className="mt-1 truncate text-xl">{user.first_name || user.username}</h2>
          <span className="mt-2 inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">{user.role}</span>
        </div>
        <nav className="flex gap-1 overflow-x-auto lg:flex-col">
          {navigation.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.section === "overview"}
              className={({ isActive }) => `flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${
                isActive ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              {item.icon}{item.label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto hidden rounded-xl bg-slate-100 p-3 text-xs leading-relaxed text-slate-600 lg:block">
          Account and marketplace activity, in one place.
        </div>
      </aside>

      <main className="flex min-w-0 flex-col gap-5">
        <header className="surface-card flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{user.role} workspace</p>
            <h1 className="mt-1 text-2xl">{pageTitle}</h1>
          </div>
          <button type="button" className="btn-secondary" disabled={loading} onClick={loadDashboard}>
            <ArrowClockwiseIcon size={16} />Refresh
          </button>
        </header>

        {loadError && (
          <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
            {loadError}
          </div>
        )}

        {activeSection === "overview" && (
          <div className="flex flex-col gap-5">
            {user.role === "DEALER" && !user.dealership && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                Complete dealership registration to submit your business for review.
                <NavLink className="ml-2 font-semibold underline" to="/dashboard/verification">Start verification</NavLink>
              </div>
            )}
            {user.role === "DEALER" && user.dealership && (
              <div className="surface-card flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <h3 className="text-lg">{user.dealership.name}</h3>
                  <p className="mt-1 text-sm text-slate-600">Dealership review status</p>
                </div>
                <StatusPill status={user.dealership.verification_status || "PENDING"} />
              </div>
            )}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <SummaryCard icon={<PackageIcon />} label={user.role === "FARMER" ? "Orders placed" : "Incoming items"} value={user.role === "FARMER" ? orders.length : dealerOrderItems.length} />
              <SummaryCard icon={<TruckIcon />} label="Active deliveries" value={deliveries.filter((item) => !["DELIVERED", "CANCELLED"].includes(item.status)).length} />
              <SummaryCard icon={<CheckCircleIcon />} label="Completed items" value={orderItems.filter((item) => item.status === "FULFILLED").length} />
              {user.role === "ADMIN" ? (
                <SummaryCard icon={<ShieldCheckIcon />} label="Pending reviews" value={verifications.filter((item) => item.status === "PENDING").length} />
              ) : (
                <SummaryCard icon={<ClipboardTextIcon />} label="Pending items" value={orderItems.filter((item) => item.status === "PENDING").length} />
              )}
            </div>
            <div className="surface-card flex flex-col gap-3 p-4 sm:p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-lg">Recent activity</h3>
                <NavLink className="text-sm font-semibold text-slate-700 underline" to={user.role === "ADMIN" ? "/dashboard/verification" : "/dashboard/orders"}>
                  View details
                </NavLink>
              </div>
              {allOrders.length === 0 ? (
                <EmptyState text={user.role === "FARMER" ? "Your orders will appear here once you check out." : user.role === "ADMIN" ? "There are no orders to show." : "Incoming orders will appear here."} />
              ) : (
                allOrders.slice(0, 4).map((record) => (
                  <div key={record.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {user.role === "FARMER" ? `Order ${record.id.slice(0, 8)}` : record.product_name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {user.role === "FARMER" ? new Date(record.created_at).toLocaleDateString() : `${record.quantity} ${record.product_unit || "items"} · ${record.farmer_name}`}
                      </p>
                    </div>
                    <StatusPill status={user.role === "FARMER" ? record.payment?.status : record.status} />
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeSection === "orders" && (
          user.role === "FARMER" ? (
            <div className="flex flex-col gap-4">
              {orders.length === 0 && !loading ? <EmptyState text="No orders yet. Orders placed from your cart will appear here." /> : null}
              {orders.map((order) => (
                <article key={order.id} className="surface-card flex flex-col gap-4 p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-3">
                    <div>
                      <h3 className="text-lg">Order {order.id.slice(0, 8)}</h3>
                      <p className="mt-1 text-sm text-slate-500">{new Date(order.created_at).toLocaleString()} · {order.fulfillment_type}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusPill status={order.payment?.status} />
                      {order.payment?.status === "PENDING" && (
                        <button type="button" className="btn-secondary" onClick={() => openPaymentForm(order)}>Update payment</button>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col gap-2">
                    {(order.items || []).map((item) => (
                      <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-3">
                        <div>
                          <p className="font-semibold text-slate-900">{item.product_name}</p>
                          <p className="text-sm text-slate-500">{item.dealership_name} · {item.quantity} × UGX {Number(item.unit_price).toLocaleString()}</p>
                        </div>
                        <StatusPill status={item.status} />
                      </div>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="text-slate-600">Total</span>
                    <span className="font-bold text-slate-900">UGX {Number(order.total_amount).toLocaleString()}</span>
                  </div>
                </article>
              ))}
            </div>
          ) : user.role === "DEALER" ? (
            <div className="flex flex-col gap-3">
              {!user.is_verified && <EmptyState text="Order management becomes available after your dealership is approved." />}
              {user.is_verified && dealerOrderItems.length === 0 && !loading && <EmptyState text="No incoming orders at the moment." />}
              {dealerOrderItems.map((item) => (
                <article key={item.id} className="surface-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg">{item.product_name}</h3>
                      <StatusPill status={item.status} />
                    </div>
                    <p className="mt-1 text-sm text-slate-600">{item.quantity} {item.product_unit} · UGX {Number(item.subtotal).toLocaleString()}</p>
                    <p className="mt-1 text-xs text-slate-500">Order {item.order.slice(0, 8)} · {item.farmer_name} · {item.farmer_phone}</p>
                    <p className="text-xs text-slate-500">Fulfillment: {item.fulfillment_type}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {item.status === "PENDING" && (
                      <>
                        <button type="button" className="btn-primary" onClick={() => actOnItem(handleAcceptOrderItem, item.id)}>Accept</button>
                        <button type="button" className="btn-secondary" onClick={() => actOnItem(handleRejectOrderItem, item.id)}>Reject</button>
                      </>
                    )}
                    {item.status === "ACCEPTED" && item.fulfillment_type === "PICKUP" && (
                      <button type="button" className="btn-primary" onClick={() => actOnItem(handleFulfillOrderItem, item.id)}>Mark fulfilled</button>
                    )}
                    {item.delivery && <NavLink className="btn-secondary" to="/dashboard/deliveries">Track delivery</NavLink>}
                  </div>
                </article>
              ))}
            </div>
          ) : <EmptyState text="Order management is available to farmers and dealers." />
        )}

        {activeSection === "deliveries" && (
          deliveries.length === 0 && !loading ? (
            <EmptyState text="No delivery records yet. Tracking appears after a dealer accepts a delivery order." />
          ) : (
            <div className="flex flex-col gap-4">
              {deliveries.map((delivery) => (
                <DeliveryCard
                  key={delivery.id}
                  delivery={delivery}
                  item={relatedDeliveryItem(delivery)}
                  user={user}
                  onUpdate={updateDelivery}
                />
              ))}
            </div>
          )
        )}

        {activeSection === "verification" && (
          user.role === "ADMIN" ? (
            <div className="flex flex-col gap-3">
              {verifications.length === 0 && !loading ? <EmptyState text="No dealership verification submissions." /> : null}
              {verifications.map((verification) => (
                <article key={verification.id} className="surface-card flex flex-col gap-3 p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg">{verification.dealership_name}</h3>
                      <p className="mt-1 text-sm text-slate-600">Dealer: {verification.dealer_username} · License {verification.license_number}</p>
                      <p className="text-xs text-slate-500">Submitted {new Date(verification.submitted_at).toLocaleString()}</p>
                    </div>
                    <StatusPill status={verification.status} />
                  </div>
                  <a className="w-fit text-sm font-semibold text-slate-700 underline" href={verification.registration_document} target="_blank" rel="noreferrer">View registration document</a>
                  {verification.admin_notes && <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">{verification.admin_notes}</p>}
                  {verification.status === "PENDING" && (
                    <>
                      <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
                        Review notes
                        <textarea rows={2} value={adminNotes[verification.id] || ""} onChange={(event) => setAdminNotes((current) => ({ ...current, [verification.id]: event.target.value }))} />
                      </label>
                      <div className="flex flex-wrap gap-2">
                        <button type="button" className="btn-primary" onClick={() => reviewVerification(verification, "approve")}><CheckCircleIcon />Approve</button>
                        <button type="button" className="btn-secondary" onClick={() => reviewVerification(verification, "reject")}><XCircleIcon />Reject</button>
                      </div>
                    </>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {!user.dealership ? (
                <form onSubmit={handleCreateDealership} className="surface-card flex flex-col gap-4 p-4 sm:p-5">
                  <div>
                    <h3 className="text-lg">Register your dealership</h3>
                    <p className="mt-1 text-sm text-slate-600">Submit business details and registration documents for admin review.</p>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">Business name<input required value={dealershipForm.name} onChange={(event) => setDealershipForm((current) => ({ ...current, name: event.target.value }))} /></label>
                    <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">License number<input required value={dealershipForm.license_number} onChange={(event) => setDealershipForm((current) => ({ ...current, license_number: event.target.value }))} /></label>
                    <label className="flex flex-col gap-1 text-sm font-medium text-slate-700 sm:col-span-2">Description<textarea rows={3} value={dealershipForm.description} onChange={(event) => setDealershipForm((current) => ({ ...current, description: event.target.value }))} /></label>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 rounded-xl bg-slate-50 p-3">
                    <MapPinIcon className="text-slate-600" />
                    <span className="min-w-0 flex-1 text-sm text-slate-600">
                      {dealershipForm.latitude ? `${dealershipForm.location_label || "Pinned location"} · ${dealershipForm.latitude}, ${dealershipForm.longitude}` : "Set your dealership location on the map"}
                    </span>
                    <button type="button" className="btn-secondary" onClick={selectDealershipLocation}>Choose location</button>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">Registration document<input type="file" accept=".pdf,image/*" required onChange={(event) => setRegistrationDocument(event.target.files?.[0] || null)} /></label>
                    <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">Logo <span className="font-normal text-slate-500">(optional)</span><input type="file" accept="image/*" onChange={(event) => setLogo(event.target.files?.[0] || null)} /></label>
                  </div>
                  <button type="submit" disabled={creatingDealership || !dealershipForm.latitude || !dealershipForm.longitude} className="btn-primary w-full justify-center disabled:cursor-not-allowed disabled:opacity-50">
                    {creatingDealership ? "Submitting..." : "Submit for verification"}
                  </button>
                </form>
              ) : (
                <article className="surface-card flex flex-col gap-4 p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {user.dealership.logo ? <img src={user.dealership.logo} alt="" className="h-12 w-12 rounded-xl object-cover" /> : <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-600"><StorefrontIcon size={24} /></div>}
                      <div><h3 className="text-lg">{user.dealership.name}</h3><p className="text-sm text-slate-500">License {user.dealership.license_number}</p></div>
                    </div>
                    <StatusPill status={user.dealership.verification_status || "PENDING"} />
                  </div>
                  <p className="text-sm text-slate-600">{user.dealership.verification_notes || "Your submission is in the verification queue. We will update this status after review."}</p>
                  {user.dealership.registration_document && <a className="w-fit text-sm font-semibold text-slate-700 underline" href={user.dealership.registration_document} target="_blank" rel="noreferrer">View submitted document</a>}
                  {user.dealership.verification_status === "REJECTED" && <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">Please contact support to resolve the review before resubmitting.</p>}
                </article>
              )}
            </div>
          )
        )}
      </main>
    </section>
  );
}

function SummaryCard({ icon, label, value }) {
  return (
    <div className="surface-card flex items-center gap-3 p-4">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700">{icon}</div>
      <div><p className="text-xs font-medium text-slate-500">{label}</p><p className="mt-0.5 text-xl font-bold text-slate-900">{value}</p></div>
    </div>
  );
}

function EmptyState({ text }) {
  return <div className="surface-card flex min-h-40 flex-col items-center justify-center gap-2 p-6 text-center text-slate-500"><SealCheckIcon size={26} /><p className="text-sm">{text}</p></div>;
}

export default DashboardPage;
