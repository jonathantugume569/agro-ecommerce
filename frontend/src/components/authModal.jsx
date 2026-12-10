import { useState } from "react";
import { useApp } from "../contexts/appContext";

function AuthModal({ onSuccess }) {
  const { login, register } = useApp();
  const [mode, setMode] = useState("login");
  const [role, setRole] = useState("FARMER");
  const [form, setForm] = useState({
    username: "",
    password: "",
    confirmPassword: "",
    email: "",
    phone_number: "",
    first_name: "",
    last_name: "",
    farm_name: "",
    national_id_number: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const isRegistering = mode === "register";

  const update = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isRegistering && form.password !== form.confirmPassword) return;

    setSubmitting(true);
    try {
      if (isRegistering) {
        await register(role, form);
      } else {
        await login(form.username.trim(), form.password);
      }
      onSuccess?.();
    } catch {
      // The context reports API errors through the app toast.
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {isRegistering && (
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
          {["FARMER", "DEALER"].map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setRole(item)}
              className={`rounded-lg px-3 py-2 text-sm ${
                role === item
                  ? "bg-white text-slate-900 shadow-sm"
                  : "bg-transparent text-slate-600"
              }`}
            >
              {item === "FARMER" ? "Farmer" : "Dealer"}
            </button>
          ))}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        {isRegistering && (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
                First name
                <input name="first_name" autoComplete="given-name" value={form.first_name} onChange={update} />
              </label>
              <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
                Last name
                <input name="last_name" autoComplete="family-name" value={form.last_name} onChange={update} />
              </label>
            </div>
            <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
              Email
              <input name="email" type="email" autoComplete="email" value={form.email} onChange={update} />
            </label>
            <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
              Phone number
              <input name="phone_number" type="tel" autoComplete="tel" required value={form.phone_number} onChange={update} />
            </label>
            {role === "FARMER" ? (
              <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
                Farm name <span className="font-normal text-slate-500">(optional)</span>
                <input name="farm_name" value={form.farm_name} onChange={update} />
              </label>
            ) : (
              <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
                National ID <span className="font-normal text-slate-500">(optional)</span>
                <input name="national_id_number" value={form.national_id_number} onChange={update} />
              </label>
            )}
          </>
        )}

        <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
          Username
          <input
            name="username"
            autoComplete="username"
            required
            value={form.username}
            onChange={update}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
          Password
          <input
            name="password"
            type="password"
            autoComplete={isRegistering ? "new-password" : "current-password"}
            minLength={isRegistering ? 6 : undefined}
            required
            value={form.password}
            onChange={update}
          />
        </label>
        {isRegistering && (
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
            Confirm password
            <input
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              required
              value={form.confirmPassword}
              onChange={update}
            />
            {form.confirmPassword && form.password !== form.confirmPassword && (
              <span className="text-xs font-normal text-rose-700">
                Passwords do not match.
              </span>
            )}
          </label>
        )}

        {isRegistering && role === "DEALER" && (
          <p className="rounded-lg bg-slate-100 p-3 text-xs text-slate-600">
            Dealer accounts need an approved dealership before products and orders become available.
          </p>
        )}

        <button
          type="submit"
          disabled={
            submitting ||
            (isRegistering && form.password !== form.confirmPassword)
          }
          className="btn-primary mt-1 w-full justify-center disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting
            ? isRegistering
              ? "Creating account..."
              : "Signing in..."
            : isRegistering
              ? "Create account"
              : "Sign in"}
        </button>
      </form>

      <button
        type="button"
        className="w-full justify-center bg-transparent text-sm font-medium text-slate-600 hover:bg-slate-100"
        onClick={() => setMode(isRegistering ? "login" : "register")}
      >
        {isRegistering
          ? "Already have an account? Sign in"
          : "New to AgroEcom? Create an account"}
      </button>
    </div>
  );
}

export default AuthModal;
