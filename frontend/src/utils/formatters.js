// Remove empty filters so they are not sent as ?q=&role=
export function clean(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== "" && v !== null && v !== undefined)
  );
}

export function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatDateTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-UG", { dateStyle: "medium", timeStyle: "short" });
}

export function formatPrice(value) {
  if (value === null || value === undefined || value === "") return "";
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "";
  return `UGX ${amount.toLocaleString("en-UG", { maximumFractionDigits: 0 })}`;
}

function messageText(value) {
  if (Array.isArray(value)) return value.map(messageText).filter(Boolean).join(" ");
  if (typeof value === "string") return value;
  if (value && typeof value === "object") {
    return Object.values(value).map(messageText).filter(Boolean).join(" ");
  }
  return "";
}

export function getErrorMessage(error, fallback = "Something went wrong.") {
  const data = error?.response?.data;
  if (!error?.response) {
    return error?.message === "Network Error"
      ? "Cannot reach the server. Check your connection and try again."
      : error?.message || fallback;
  }
  if (typeof data === "string") return data;
  if (Array.isArray(data)) return messageText(data) || fallback;

  const directMessage = data?.detail ?? data?.error ?? data?.non_field_errors;
  if (directMessage) return messageText(directMessage) || fallback;

  const fieldMessages = Object.entries(data || {})
    .filter(([key]) => !["detail", "error", "non_field_errors"].includes(key))
    .map(([, value]) => messageText(value))
    .filter(Boolean);
  if (fieldMessages.length) return fieldMessages.join(" ");
  return fallback;
}

export function getFieldErrors(error) {
  const data = error?.response?.data;
  if (!data || typeof data !== "object" || Array.isArray(data)) return {};
  return Object.fromEntries(
    Object.entries(data).filter(
      ([key]) => !["detail", "error", "non_field_errors"].includes(key)
    )
  );
}