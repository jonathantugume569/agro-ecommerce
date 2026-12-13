import {
  ArrowClockwiseIcon,
  ArrowLeftIcon,
  CheckCircleIcon,
  HouseIcon,
  MapPinIcon,
  PackageIcon,
  ShieldCheckIcon,
  TruckIcon,
  XCircleIcon,
} from "@phosphor-icons/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import AgroMap from "../components/map";
import AuthModal from "../components/authModal";
import { DELIVERY_STATUSES, PAYMENT_STATUSES } from "../common/types";
import { useApp } from "../contexts/appContext";
import {
  approveVerification,
  asList,
  createDealership,
  fetchDeliveries,
  fetchVerifications,
  rejectVerification,
} from "../services/requests";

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
  if (status === "REFUNDED") {
    return "bg-gray-200 text-gray-700";
  }
  return "bg-amber-100 text-amber-800";
};

function StatusPill({ status }) {
  return (
    <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(status)}`}>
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
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
        Payment status
        <select value={status} onChange={(event) => setStatus(event.target.value)}>
          {PAYMENT_STATUSES.map((item) => (
            <option key={item} value={item}>{item.replaceAll("_", " ")}</option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
        Receipt or transaction reference
        <input value={reference} onChange={(event) => setReference(event.target.value)} />
      </label>
      <button type="submit" className="btn-primary justify-center" disabled={saving}>
        {saving ? "Saving…" : "Save payment"}
      </button>
    </form>
  );
}

function DeliveryTracker({ delivery, user, onUpdate }) {
  const [status, setStatus] = useState(delivery.status);
  const [latitude, setLatitude] = useState(delivery.current_latitude || "");
  const [longitude, setLongitude] = useState(delivery.current_longitude || "");
  const [saving, setSaving] = useState(false);
  const isDealer = user.role === "DEALER";
  const selectedLocation = useMemo(() => {
    if (latitude === "" || longitude === "") return null;
    return {
      latitude: Number(latitude),
      longitude: Number(longitude),
      address: "Current delivery position",
    };
  }, [latitude, longitude]);
  const markers = [
    {
      id: `${delivery.id}-pickup`,
      lat: delivery.pickup_latitude,
      lng: delivery.pickup_longitude,
      label: `Pickup · ${delivery.pickup_label || "Dealership"}`,
    },
    {
      id: `${delivery.id}-dropoff`,
      lat: delivery.dropoff_latitude,
      lng: delivery.dropoff_longitude,
      label: `Drop-off · ${delivery.dropoff_label || "Customer"}`,
    },
    // Dealers see their editable pin instead; farmers see the last saved position
    ...(isDealer
      ? []
      : [
          {
            id: `${delivery.id}-current`,
            lat: delivery.current_latitude,
            lng: delivery.current_longitude,
            label: "Current position",
          },
        ]),
  ].filter(
    (marker) =>
      Number.isFinite(parseFloat(marker.lat)) &&
      Number.isFinite(parseFloat(marker.lng)),
  );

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
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl">Delivery tracking</h2>
          <p className="mt-1 text-sm text-gray-600">
            {delivery.dropoff_label || "Delivery destination"}
          </p>
        </div>
        <StatusPill status={delivery.status} />
      </div>

      <AgroMap
        mode={isDealer ? "select" : "view"}
        selectedLocation={isDealer ? selectedLocation : null}
        onSelect={(location) => {
          setLatitude(String(location.latitude));
          setLongitude(String(location.longitude));
        }}
        markers={markers}
        heightClass="h-72 md:h-96"
      />

      {isDealer && (
        <form onSubmit={submit} className="flex flex-wrap items-end gap-3">
          <label className="flex min-w-48 flex-1 flex-col gap-1 text-sm font-medium text-gray-700">
            Tracking status
            <select value={status} onChange={(event) => setStatus(event.target.value)}>
              {DELIVERY_STATUSES.map((value) => (
                <option key={value} value={value}>{value.replaceAll("_", " ")}</option>
              ))}
            </select>
          </label>
          <p className="min-w-52 flex-1 text-xs text-gray-500">
            Click the map to set the current position. Coordinates:{" "}
            {latitude && longitude ? `${latitude}, ${longitude}` : "not set"}
          </p>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? "Saving…" : "Save tracking"}
          </button>
        </form>
      )}
      <p className="text-xs text-gray-500">
        Last updated {delivery.updated_at ? new Date(delivery.updated_at).toLocaleString() : "—"}
      </p>
    </div>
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
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [adminNotes, setAdminNotes] = useState({});
  const [search, setSearch] = useState("");
  const [dealershipForm, setDealershipForm] = useState({
    name: "",
    description: "",
    license_number: "",
    latitude: "",
    longitude: "",
    location_label: "",
  });
  const [registrationDocument, setRegistrationDocument] = useState(null);
  const [creatingDealership, setCreatingDealership] = useState(false);
  const mapDraftRef = useRef(null);

  const path = location.pathname.replace(/^\/dashboard\/?/, "");
  const hasOrders = Boolean(
    user?.role === "FARMER" || (user?.role === "DEALER" && user.is_verified),
  );
  const [section = hasOrders ? "orders" : "dealership", recordId] = path.split("/");
  const isDetail = Boolean(recordId);
  const isDealerBlocked =
    user?.role === "DEALER" &&
    user.dealership &&
    !user.is_verified;
  const isPendingDealer =
    isDealerBlocked &&
    (!user.dealership.verification_status ||
      user.dealership.verification_status === "PENDING");

  const orderItems = user?.role === "FARMER"
    ? orders.flatMap((order) => order.items || [])
    : dealerOrderItems;
  const orderByItemId = useMemo(
    () => new Map(orderItems.map((item) => [item.id, item])),
    [orderItems],
  );
  const delivery = isDetail && section === "deliveries"
    ? deliveries.find((item) => item.id === recordId)
    : null;
  const selectedOrder = isDetail && section === "orders"
    ? user?.role === "FARMER"
      ? orders.find((item) => item.id === recordId)
      : dealerOrderItems.find((item) => item.id === recordId)
    : null;

  const loadDashboard = useCallback(async (account) => {
    if (!account) return;
    setLoading(true);
    setLoadError("");
    try {
      const tasks = [
        fetchDeliveries().then((result) => setDeliveries(asList(result))),
      ];
      if (account.role === "FARMER" || (account.role === "DEALER" && account.is_verified)) {
        tasks.push(refreshOrders(account));
      }
      if (account.role === "ADMIN") {
        tasks.push(fetchVerifications().then((result) => setVerifications(asList(result))));
      }
      await Promise.all(tasks);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not load dashboard data.";
      setLoadError(message);
      notify.error("Dashboard could not be loaded", message);
    } finally {
      setLoading(false);
    }
  }, [notify, refreshOrders]);

  useEffect(() => {
    if (user) loadDashboard(user);
  }, [
    loadDashboard,
    user?.id,
    user?.role,
    user?.is_verified,
    user?.dealership?.id,
    user?.dealership?.verification_status,
  ]);

  useEffect(() => {
    if (!user) return; // wait for sign-in so deep links survive a page reload
    const allowed = hasOrders ? ["orders", "deliveries"] : ["dealership"];
    if (!allowed.includes(section) || (hasOrders && !path)) {
      navigate(hasOrders ? "/dashboard/orders" : "/dashboard", { replace: true });
    }
  }, [navigate, section, hasOrders, path, user]);

  const refreshDashboard = async () => {
    setRefreshing(true);
    try {
      const latestUser = await refreshMe();
      await loadDashboard(latestUser || user);
    } catch (error) {
      notify.error(
        "Refresh failed",
        error instanceof Error ? error.message : "Could not refresh dashboard data.",
      );
    } finally {
      setRefreshing(false);
    }
  };

  const openPaymentForm = (order) => {
    openModal({
      title: `Payment · ${order.id.slice(0, 8)}`,
      description: "Save the current payment state and receipt reference.",
      content: (
        <PaymentUpdateForm
          order={order}
          onSave={async (id, payload) => {
            await confirmPayment(id, payload);
            closeModal();
          }}
        />
      ),
    });
  };

  const actOnOrderItem = async (action, itemId) => {
    try {
      await action(itemId);
      await loadDashboard(user);
    } catch {
      // The order action reports API errors through the app toast.
    }
  };

  const updateDelivery = async (id, payload) => {
    try {
      await handleUpdateDelivery(id, payload);
      await loadDashboard(user);
    } catch {
      // The delivery action reports API errors through the app toast.
    }
  };

  const openDealershipLocation = () => {
    mapDraftRef.current = dealershipForm.latitude
      ? {
          latitude: Number(dealershipForm.latitude),
          longitude: Number(dealershipForm.longitude),
          address: dealershipForm.location_label,
        }
      : null;
    openModal({
      title: "Choose dealership location",
      size: "lg",
      confirmText: "Use location",
      content: (
        <AgroMap
          mode="select"
          selectedLocation={mapDraftRef.current}
          onSelect={(value) => {
            mapDraftRef.current = value;
          }}
        />
      ),
      onConfirm: () => {
        if (!mapDraftRef.current) {
          notify.warning("Select a location on the map first.");
          throw new Error("No location selected.");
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

  const submitDealership = async (event) => {
    event.preventDefault();
    if (!registrationDocument) {
      notify.warning("Upload your registration document.");
      return;
    }
    const body = new FormData();
    Object.entries(dealershipForm).forEach(([key, value]) => body.append(key, value));
    body.append("registration_document", registrationDocument);
    setCreatingDealership(true);
    try {
      await createDealership(body);
      const latestUser = await refreshMe();
      await loadDashboard(latestUser || user);
      notify.success("Dealership submitted. Your account is awaiting verification.");
    } catch (error) {
      notify.error(
        "Could not submit dealership",
        error instanceof Error ? error.message : undefined,
      );
    } finally {
      setCreatingDealership(false);
    }
  };

  const reviewVerification = async (verification, action) => {
    const notes = adminNotes[verification.id] || "";
    if (action === "reject" && !notes.trim()) {
      notify.warning("Add a reason before rejecting a submission.");
      return;
    }
    try {
      await (action === "approve"
        ? approveVerification(verification.id, notes)
        : rejectVerification(verification.id, notes));
      notify.success(action === "approve" ? "Dealership approved." : "Submission rejected.");
      await loadDashboard(user);
    } catch (error) {
      notify.error(
        "Could not update verification",
        error instanceof Error ? error.message : undefined,
      );
    }
  };

  const runOrderAction = async (action, id) => {
    try {
      await action(id);
      await loadDashboard(user);
      navigate("/dashboard/orders");
    } catch {
      // The order action reports API errors through the app toast.
    }
  };

  const sectionName = isDetail
    ? section === "orders" ? "Order details" : "Delivery details"
    : section === "orders"
      ? "Orders"
      : section === "deliveries"
        ? "Deliveries"
        : user?.role === "ADMIN" ? "Verification" : "Dealership";

  if (isInitializing) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="surface-card p-6 text-sm text-gray-600">
          Preparing your account…
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex h-full items-center justify-center p-4">
        <section className="surface-card flex max-w-lg flex-col items-center gap-4 p-6 text-center">
          <ShieldCheckIcon size={34} className="text-gray-600" />
          <h1 className="text-2xl">Sign in to continue</h1>
          <p>Access your orders, delivery tracking and account activity.</p>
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
      </div>
    );
  }

  const navigation = hasOrders
    ? [
        { to: "/dashboard/orders", label: "Orders", icon: <PackageIcon /> },
        { to: "/dashboard/deliveries", label: "Deliveries", icon: <TruckIcon /> },
      ]
    : [
        {
          to: "/dashboard",
          label: user.role === "ADMIN" ? "Verification" : "Dealership",
          icon: <HouseIcon />,
        },
      ];

  const orderRecords = user.role === "FARMER"
    ? orders.map((order) => ({
        id: order.id,
        name: `Order ${order.id.slice(0, 8)}`,
        secondary: `${order.items?.length || 0} items · ${order.fulfillment_type}`,
        amount: `UGX ${Number(order.total_amount).toLocaleString()}`,
        status: order.payment?.status,
        target: `/dashboard/orders/${order.id}`,
        order,
      }))
    : dealerOrderItems.map((item) => ({
        id: item.id,
        name: item.product_name,
        secondary: `${item.quantity} ${item.product_unit || "items"} · ${item.farmer_name}`,
        amount: `UGX ${Number(item.subtotal).toLocaleString()}`,
        status: item.status,
        target: `/dashboard/orders/${item.id}`,
        item,
      }));
  const deliveryRecords = deliveries.map((item) => {
    const orderItem = orderByItemId.get(item.order_item);
    return {
      ...item,
      orderItem,
      label: orderItem?.product_name || `Order ${item.order_item.slice(0, 8)}`,
      target: `/dashboard/deliveries/${item.id}`,
    };
  });
  const visibleOrderRecords = orderRecords.filter((item) =>
    `${item.name} ${item.secondary} ${item.status}`.toLowerCase().includes(search.toLowerCase()),
  );
  const visibleDeliveryRecords = deliveryRecords.filter((item) =>
    `${item.label} ${item.dropoff_label} ${item.status}`.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <section className="grid h-full min-h-0 grid-rows-[auto_minmax(0,1fr)] gap-2 p-2 md:grid-cols-[15rem_minmax(0,1fr)] md:grid-rows-1">
      <aside className="surface-container flex min-h-0 flex-col gap-4 overflow-hidden p-3">
        <div className="flex items-center gap-3 border-b border-gray-300 pb-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gray-800 text-sm font-bold text-white">
            {([user.first_name, user.last_name].filter(Boolean).join(" ") || user.username)
              .split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-gray-900">
              {[user.first_name, user.last_name].filter(Boolean).join(" ") || user.username}
            </p>
            <p className="truncate text-xs text-gray-500">{user.email || user.role}</p>
          </div>
        </div>
        <nav className="flex flex-wrap gap-1 md:flex-col">
          {navigation.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/dashboard"}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-medium ${
                  isActive
                    ? "bg-gray-800 text-white"
                    : "text-gray-700 hover:bg-gray-300"
                }`
              }
            >
              {item.icon}{item.label}
            </NavLink>
          ))}
        </nav>
        {isPendingDealer && (
          <div className="hidden rounded-lg bg-amber-100 p-3 text-xs leading-relaxed text-amber-900 md:block">
            Awaiting verification
          </div>
        )}
        {isDealerBlocked &&
          user.dealership.verification_status === "REJECTED" && (
            <div className="surface-tonal mb-4 flex flex-wrap items-center gap-3 p-4">
              <ShieldCheckIcon size={22} />
              <div>
                <h2 className="text-base">Verification needs attention</h2>
                <p className="text-sm">
                  {user.dealership.verification_notes ||
                    "Your dealership application was declined. Contact support for next steps."}
                </p>
              </div>
              <StatusPill status="REJECTED" />
            </div>
          )}
      </aside>

      <div className="flex min-h-0 min-w-0 flex-col overflow-hidden">
        <header className="surface-container flex shrink-0 flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            {isDetail && (
              <button
                type="button"
                className="btn-text"
                aria-label="Back to list"
                onClick={() => navigate(`/dashboard/${section}`)}
              >
                <ArrowLeftIcon />
              </button>
            )}
            <h1 className="truncate text-xl">{sectionName}</h1>
          </div>
          <div className="flex min-w-0 items-center gap-2">
            {!isDetail && section !== "dealership" && (
              <input
                aria-label={`Search ${sectionName.toLowerCase()}`}
                className="max-w-64"
                placeholder="Search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            )}
            <button
              type="button"
              className="btn-text"
              disabled={loading || refreshing}
              onClick={refreshDashboard}
              aria-label="Refresh dashboard"
            >
              <ArrowClockwiseIcon className={loading || refreshing ? "animate-spin" : ""} />
            </button>
          </div>
        </header>

        <div className="surface-container mt-2 min-h-0 flex-1 overflow-y-auto p-0">
          {loadError && (
            <div role="alert" className="surface-tonal mb-3 p-3 text-sm text-rose-800">
              {loadError}
            </div>
          )}

          {isPendingDealer && (
            <div className="surface-tonal mb-4 flex flex-wrap items-center gap-3 p-4">
              <ShieldCheckIcon size={22} />
              <div>
                <h2 className="text-base">Awaiting verification</h2>
                <p className="text-sm">
                  {user.dealership.name} is being reviewed. Dealer orders and inventory unlock after approval.
                </p>
              </div>
              <StatusPill status={user.dealership.verification_status || "PENDING"} />
            </div>
          )}

          {section === "dealership" && !isDetail && (
            <div className="flex flex-col gap-4">
              {user.role === "DEALER" && !user.dealership && (
                <form onSubmit={submitDealership} className="surface-card flex flex-col gap-3 p-4">
                  <div>
                    <h2 className="text-lg">Register dealership</h2>
                    <p className="text-sm text-gray-600">Submit business details for verification.</p>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="flex flex-col gap-1 text-sm font-medium">Business name
                      <input required value={dealershipForm.name} onChange={(event) => setDealershipForm((old) => ({ ...old, name: event.target.value }))} />
                    </label>
                    <label className="flex flex-col gap-1 text-sm font-medium">License number
                      <input required value={dealershipForm.license_number} onChange={(event) => setDealershipForm((old) => ({ ...old, license_number: event.target.value }))} />
                    </label>
                    <label className="flex flex-col gap-1 text-sm font-medium sm:col-span-2">Description
                      <textarea rows={2} value={dealershipForm.description} onChange={(event) => setDealershipForm((old) => ({ ...old, description: event.target.value }))} />
                    </label>
                    <label className="flex flex-col gap-1 text-sm font-medium">Registration document
                      <input type="file" accept=".pdf,image/*" required onChange={(event) => setRegistrationDocument(event.target.files?.[0] || null)} />
                    </label>
                    <div className="flex flex-col justify-end gap-2">
                      <button type="button" className="btn-secondary justify-center" onClick={openDealershipLocation}>
                        <MapPinIcon />Choose map location
                      </button>
                      <span className="text-xs text-gray-500">
                        {dealershipForm.latitude ? `${dealershipForm.location_label} · ${dealershipForm.latitude}, ${dealershipForm.longitude}` : "A map location is required"}
                      </span>
                    </div>
                  </div>
                  <button type="submit" className="btn-primary self-start" disabled={creatingDealership || !dealershipForm.latitude}>
                    {creatingDealership ? "Submitting…" : "Submit for verification"}
                  </button>
                </form>
              )}

              {user.role === "ADMIN" && (
                <section className="surface-card overflow-hidden">
                  <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
                    <h2 className="text-lg">Dealerships to review</h2>
                    <span className="text-xs text-gray-500">{verifications.filter((item) => item.status === "PENDING").length} pending</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table>
                      <thead>
                        <tr><th>Business</th><th>Dealer</th><th>License</th><th>Status</th><th>Action</th></tr>
                      </thead>
                      <tbody>
                        {verifications.filter((item) => item.status === "PENDING").map((verification) => (
                          <tr key={verification.id} className="border-t border-gray-200">
                            <td className="font-medium">{verification.dealership_name}</td>
                            <td>{verification.dealer_username}</td>
                            <td>{verification.license_number}</td>
                            <td><StatusPill status={verification.status} /></td>
                            <td>
                              <div className="flex items-center gap-2">
                                <a className="btn-text" href={verification.registration_document} target="_blank" rel="noreferrer">Document</a>
                                <button type="button" className="btn-text" aria-label="Approve dealership" onClick={() => reviewVerification(verification, "approve")}><CheckCircleIcon className="text-emerald-700" /></button>
                                <button type="button" className="btn-text" aria-label="Reject dealership" onClick={() => reviewVerification(verification, "reject")}><XCircleIcon className="text-rose-700" /></button>
                              </div>
                              <input className="mt-1" aria-label={`Review note for ${verification.dealership_name}`} placeholder="Optional approval note / required rejection reason" value={adminNotes[verification.id] || ""} onChange={(event) => setAdminNotes((old) => ({ ...old, [verification.id]: event.target.value }))} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {verifications.filter((item) => item.status === "PENDING").length === 0 && (
                      <p className="p-4 text-sm text-gray-500">No submissions waiting for review.</p>
                    )}
                  </div>
                </section>
              )}
            </div>
          )}

          {section === "orders" && !isDetail && user.role === "FARMER" && (
            <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <SummaryCard label="Orders" value={orders.length} icon={<PackageIcon />} />
              <SummaryCard label="Deliveries in progress" value={deliveries.filter((item) => !["DELIVERED", "CANCELLED"].includes(item.status)).length} icon={<TruckIcon />} />
              <SummaryCard label="Completed deliveries" value={deliveries.filter((item) => item.status === "DELIVERED").length} icon={<CheckCircleIcon />} />
            </div>
          )}

          {section === "orders" && !isDetail && (
            isDealerBlocked ? null : (
              <section className="surface-card overflow-hidden">
                <OrderTable
                  records={visibleOrderRecords}
                  empty={loading ? "Loading orders…" : "No orders to show."}
                  onOpen={(target) => navigate(target)}
                  onPayment={openPaymentForm}
                  onItemAction={actOnOrderItem}
                  dealer={user.role === "DEALER"}
                  acceptAction={handleAcceptOrderItem}
                  rejectAction={handleRejectOrderItem}
                  fulfillAction={handleFulfillOrderItem}
                />
              </section>
            )
          )}

          {section === "deliveries" && !isDetail && (
            isDealerBlocked ? null : (
              <section className="surface-card overflow-hidden">
                <DeliveryTable
                  records={visibleDeliveryRecords}
                  empty={loading ? "Loading deliveries…" : "No delivery records yet."}
                  onOpen={(target) => navigate(target)}
                />
              </section>
            )
          )}

          {isDetail && section === "orders" && (
            !selectedOrder ? (
              <p className="surface-card p-4 text-sm text-gray-600">Order not found.</p>
            ) : user.role === "FARMER" ? (
              <section className="surface-card flex flex-col gap-4 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-200 pb-3">
                  <div>
                    <h2 className="text-xl">Order {selectedOrder.id.slice(0, 8)}</h2>
                    <p className="mt-1 text-sm text-gray-500">{new Date(selectedOrder.created_at).toLocaleString()} · {selectedOrder.fulfillment_type}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusPill status={selectedOrder.payment?.status} />
                    {selectedOrder.payment?.status === "PENDING" && (
                      <button type="button" className="btn-secondary" onClick={() => openPaymentForm(selectedOrder)}>Update payment</button>
                    )}
                  </div>
                </div>
                <table>
                  <thead><tr><th>Product</th><th>Dealer</th><th>Qty</th><th>Subtotal</th><th>Status</th></tr></thead>
                  <tbody>
                    {(selectedOrder.items || []).map((item) => (
                      <tr key={item.id} className="border-t border-gray-200">
                        <td><Link className="font-medium text-gray-900 underline" to={`/products/${item.product}`}>{item.product_name}</Link></td>
                        <td>{item.dealership_name}</td>
                        <td>{item.quantity} {item.product_unit}</td>
                        <td>UGX {Number(item.subtotal).toLocaleString()}</td>
                        <td><StatusPill status={item.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="text-right text-sm font-semibold">Total · UGX {Number(selectedOrder.total_amount).toLocaleString()}</p>
              </section>
            ) : (
              <section className="surface-card flex flex-col gap-4 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-xl">{selectedOrder.product_name}</h2>
                    <p className="mt-1 text-sm text-gray-600">Order for {selectedOrder.farmer_name} · {selectedOrder.farmer_phone}</p>
                    <p className="text-sm text-gray-600">{selectedOrder.quantity} {selectedOrder.product_unit} · UGX {Number(selectedOrder.subtotal).toLocaleString()}</p>
                  </div>
                  <StatusPill status={selectedOrder.status} />
                </div>
                <div className="flex flex-wrap gap-2">
                  {selectedOrder.status === "PENDING" && (
                    <>
                      <button type="button" className="btn-primary" onClick={() => runOrderAction(handleAcceptOrderItem, selectedOrder.id)}>Accept</button>
                      <button type="button" className="btn-secondary" onClick={() => runOrderAction(handleRejectOrderItem, selectedOrder.id)}>Reject</button>
                    </>
                  )}
                  {selectedOrder.status === "ACCEPTED" && selectedOrder.fulfillment_type === "PICKUP" && (
                    <button type="button" className="btn-primary" onClick={() => runOrderAction(handleFulfillOrderItem, selectedOrder.id)}>Mark fulfilled</button>
                  )}
                  {selectedOrder.delivery && <Link to={`/dashboard/deliveries/${selectedOrder.delivery.id}`} className="btn-secondary">Open delivery</Link>}
                </div>
              </section>
            )
          )}

          {isDetail && section === "deliveries" && (
            !delivery ? (
              <p className="surface-card p-4 text-sm text-gray-600">Delivery not found.</p>
            ) : (
              <section className="surface-card flex flex-col gap-4 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl">{orderByItemId.get(delivery.order_item)?.product_name || "Delivery"}</h2>
                    <p className="mt-1 text-sm text-gray-600">
                      {user.role === "DEALER"
                        ? `Delivering to ${orderByItemId.get(delivery.order_item)?.farmer_name || "farmer"}`
                        : orderByItemId.get(delivery.order_item)?.dealership_name || "From your dealer"}
                    </p>
                  </div>
                  <StatusPill status={delivery.status} />
                </div>
                <DeliveryTracker key={delivery.id} delivery={delivery} user={user} onUpdate={updateDelivery} />
              </section>
            )
          )}
        </div>
      </div>
    </section>
  );
}

function OrderTable({
  records,
  empty,
  onOpen,
  onPayment,
  onItemAction,
  dealer,
  acceptAction,
  rejectAction,
  fulfillAction,
}) {
  if (records.length === 0) {
    return <p className="p-5 text-sm text-gray-500">{empty}</p>;
  }
  return (
    <div className="overflow-x-auto">
      <table>
        <thead>
          <tr>
            <th>Order / item</th>
            <th>Details</th>
            <th>Amount</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {records.map((record) => (
            <tr
              key={record.id}
              tabIndex={0}
              title="Double-click to open details"
              onDoubleClick={() => onOpen(record.target)}
              onKeyDown={(event) => {
                if (event.key === "Enter") onOpen(record.target);
              }}
              className="cursor-pointer border-t border-gray-200 hover:bg-gray-50"
            >
              <td className="max-w-56 truncate font-medium text-gray-900">{record.name}</td>
              <td className="max-w-64 truncate text-gray-600">{record.secondary}</td>
              <td className="whitespace-nowrap">{record.amount}</td>
              <td><StatusPill status={record.status} /></td>
              <td onDoubleClick={(event) => event.stopPropagation()}>
                {dealer && record.item?.status === "PENDING" ? (
                  <span className="flex items-center gap-1">
                    <button type="button" className="btn-text" aria-label="Accept order" onClick={() => onItemAction(acceptAction, record.id)}><CheckCircleIcon className="text-emerald-700" /></button>
                    <button type="button" className="btn-text" aria-label="Reject order" onClick={() => onItemAction(rejectAction, record.id)}><XCircleIcon className="text-rose-700" /></button>
                  </span>
                ) : dealer && record.item?.status === "ACCEPTED" && record.item.fulfillment_type === "PICKUP" ? (
                  <button type="button" className="btn-text" onClick={() => onItemAction(fulfillAction, record.id)}>Fulfill</button>
                ) : !dealer && record.order?.payment?.status === "PENDING" ? (
                  <button type="button" className="btn-text" onClick={() => onPayment(record.order)}>Payment</button>
                ) : (
                  <button type="button" className="btn-text" onClick={() => onOpen(record.target)}>Open</button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DeliveryTable({ records, empty, onOpen }) {
  if (records.length === 0) {
    return <p className="p-5 text-sm text-gray-500">{empty}</p>;
  }
  return (
    <div className="overflow-x-auto">
      <table>
        <thead>
          <tr><th>Item</th><th>Destination</th><th>Status</th><th>Updated</th><th>Map</th></tr>
        </thead>
        <tbody>
          {records.map((item) => (
            <tr
              key={item.id}
              tabIndex={0}
              title="Double-click to open tracking"
              onDoubleClick={() => onOpen(item.target)}
              onKeyDown={(event) => {
                if (event.key === "Enter") onOpen(item.target);
              }}
              className="cursor-pointer border-t border-gray-200 hover:bg-gray-50"
            >
              <td className="max-w-60 truncate font-medium">{item.label}</td>
              <td className="max-w-60 truncate text-gray-600">{item.dropoff_label || "Saved destination"}</td>
              <td><StatusPill status={item.status} /></td>
              <td className="whitespace-nowrap text-xs text-gray-500">{new Date(item.updated_at).toLocaleString()}</td>
              <td onDoubleClick={(event) => event.stopPropagation()}>
                <button type="button" className="btn-text" onClick={() => onOpen(item.target)}>Open map</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SummaryCard({ label, value, icon }) {
  return (
    <article className="surface-card flex items-center gap-3 p-4">
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 text-gray-700">{icon}</span>
      <span>
        <span className="block text-xs text-gray-500">{label}</span>
        <span className="block text-lg font-bold text-gray-900">{value}</span>
      </span>
    </article>
  );
}

export default DashboardPage;