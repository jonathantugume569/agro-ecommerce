import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "../../context/AuthContext";
import { getErrorMessage } from "../../utils/formatters";
import { homePathForRole } from "../../utils/roles";

export default function Login() {
  const { login, isAuthenticated, user } = useAuth();
  const location = useLocation();

  const [form, setForm] = useState({ username: "", password: "" });
  const [submitting, setSubmitting] = useState(false);

  // Already logged in (or just logged in): go back where the user came from, or to their home.
  if (isAuthenticated && user) {
    const from = location.state?.from?.pathname;
    return <Navigate to={from || homePathForRole(user.role)} replace />;
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const username = form.username.trim();
    if (!username || !form.password) return;

    setSubmitting(true);
    try {
      await login(username, form.password);
      toast.success(`Welcome back, ${username}!`);
    } catch (err) {
      toast.error(
        getErrorMessage(err, "Login failed. Check your username and password.")
      );
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4">
      <form className="rounded-md bg-white p-4 m-4 w-full max-w-lg" onSubmit={handleSubmit}>
        <h1 className="border-b border-gray-200 pb-4 text-center">
          Welcome back
        </h1>

        <div className="flex flex-col mt-4">
          <div className="form-field">
            <label htmlFor="username">Username</label>
            <input
              className="input outlined"
              id="username"
              name="username"
              value={form.username}
              onChange={handleChange}
              autoComplete="username"
              required
            />
          </div>
          <div className="form-field">
            <label htmlFor="password">Password</label>
            <input
              className="input outlined"
              id="password"
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              autoComplete="current-password"
              required
            />
          </div>
        </div>

        <div className="flex flex-col gap-2 mt-4">
          <button
            className="btn primary btn-block"
            type="submit"
            disabled={submitting}
          >
            {submitting ? "Signing in..." : "Sign in"}
          </button>

          <p className="auth-switch">
            New here?{" "}
            <Link to="/register" className="link underline">
              Create an account
            </Link>
          </p>
        </div>
      </form>
    </div>
  );
}