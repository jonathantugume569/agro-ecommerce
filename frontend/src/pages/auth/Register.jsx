
import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import FormField from "../../components/common/FormField";
import { useAuth } from "../../context/AuthContext";
import { getErrorMessage, getFieldErrors } from "../../utils/formatters";
import { homePathForRole } from "../../utils/roles";

const INITIAL = {
  username: "",
  email: "",
  phone: "",
  password: "",
  confirmPassword: "",
  location: "",
  district: "",
  business_name: "",
  license_number: "",
};

export default function Register() {
  const { register, login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState("farmer");
  const [form, setForm] = useState(INITIAL);
  const [profilePicture, setProfilePicture] = useState(null);
  const [picturePreview, setPicturePreview] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [justRegistered, setJustRegistered] = useState(false);

  useEffect(() => {
    return () => {
      if (picturePreview) {
        URL.revokeObjectURL(picturePreview);
      }
    };
  }, [picturePreview]);

  if (isAuthenticated && user) {
    const target =
      justRegistered && user.role === "dealer"
        ? "/dealer/verification"
        : homePathForRole(user.role);

    return <Navigate to={target} replace />;
  }

  const isDealer = role === "dealer";

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));

    setFieldErrors((current) => ({
      ...current,
      [name]: undefined,
    }));
  }

  function handlePictureChange(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please select a valid image.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must not exceed 5 MB.");
      event.target.value = "";
      return;
    }

    setProfilePicture(file);
    setPicturePreview(URL.createObjectURL(file));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFieldErrors({});

    if (form.password !== form.confirmPassword) {
      const msg = "Passwords do not match.";
      setFieldErrors({ confirmPassword: msg });
      toast.error(msg);
      return;
    }

    const payload = new FormData();

    payload.append("username", form.username.trim());
    payload.append("email", form.email.trim());
    payload.append("phone", form.phone.trim());
    payload.append("password", form.password);
    payload.append("role", role);
    payload.append("location", form.location.trim());
    payload.append("district", form.district.trim());

    if (isDealer) {
      payload.append("business_name", form.business_name.trim());
      payload.append("license_number", form.license_number.trim());

      if (profilePicture) {
        payload.append("profile_picture", profilePicture);
      }
    }

    setSubmitting(true);
    const toastId = toast.loading("Creating your account...");

    try {
      await register(payload);
    } catch (err) {
      setFieldErrors(getFieldErrors(err));

      toast.error(
        getErrorMessage(err, "Registration failed. Please check the form."),
        { id: toastId }
      );

      setSubmitting(false);
      return;
    }

    // Account created: sign in automatically.
    try {
      setJustRegistered(true);

      await login(form.username.trim(), form.password);

      toast.success(
        isDealer
          ? "Account created! Please complete your dealer verification."
          : "Account created! Welcome to AgroEcom.",
        { id: toastId }
      );
    } catch {
      toast.info("Account created! Please sign in to continue.", {
        id: toastId,
      });

      navigate("/login", { replace: true });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4">
      <form
        className="card w-full max-w-lg"
        onSubmit={handleSubmit}
        encType="multipart/form-data"
      >
        <h1 className="border-b border-gray-200 pb-4 text-center">
          Create your account
        </h1>

        {/* Account type */}
        <div
          className="flex gap-4 border-b border-gray-200 py-4"
          role="group"
          aria-label="Account type"
        >
          <button
            type="button"
            className={`btn ${
              role === "farmer" ? "primary" : "secondary"
            } flex-1`}
            onClick={() => setRole("farmer")}
          >
            I am a farmer
          </button>

          <button
            type="button"
            className={`btn ${
              role === "dealer" ? "primary" : "secondary"
            } flex-1`}
            onClick={() => setRole("dealer")}
          >
            I am an Agro Dealer
          </button>
        </div>

        {/* Account details */}
        <fieldset className="mt-4 border-0 border-t border-gray-200 pt-4">
          <legend className="pr-2 font-bold">Account details</legend>

          <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
            <FormField
              label="Username"
              name="username"
              value={form.username}
              onChange={handleChange}
              error={fieldErrors.username}
              autoComplete="username"
              required
            />

            <FormField
              label="Email"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              error={fieldErrors.email}
              autoComplete="email"
              required
            />

            <FormField
              label="Phone"
              name="phone"
              type="tel"
              value={form.phone}
              onChange={handleChange}
              error={fieldErrors.phone}
              placeholder="+256..."
            />

            <div className="hidden sm:block" />

            <FormField
              label="Password"
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              error={fieldErrors.password}
              autoComplete="new-password"
              hint="At least 8 characters, not too common."
              required
            />

            <FormField
              label="Confirm password"
              name="confirmPassword"
              type="password"
              value={form.confirmPassword}
              onChange={handleChange}
              error={fieldErrors.confirmPassword}
              autoComplete="new-password"
              required
            />
          </div>
        </fieldset>

        {/* Dealer details */}
        {isDealer ? (
          <fieldset className="mt-4 border-0 border-t border-gray-200 pt-4">
            <legend className="pr-2 font-bold">Business details</legend>

            <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
              <FormField
                label="Business name"
                name="business_name"
                value={form.business_name}
                onChange={handleChange}
                error={fieldErrors.business_name}
                required
              />

              <FormField
                label="Trading licence number"
                name="license_number"
                value={form.license_number}
                onChange={handleChange}
                error={fieldErrors.license_number}
                required
                hint="You will upload the licence document after signing up."
              />

              <FormField
                label="Business location"
                name="location"
                value={form.location}
                onChange={handleChange}
                error={fieldErrors.location}
                placeholder="Town, street or market"
              />

              <FormField
                label="Business district"
                name="district"
                value={form.district}
                onChange={handleChange}
                error={fieldErrors.district}
              />

              {/* Dealer profile picture */}
              <div className="sm:col-span-2 mt-3">
                <label
                  htmlFor="profile_picture"
                  className="block mb-2 font-medium"
                >
                  Business profile picture
                </label>

                <input
                  id="profile_picture"
                  type="file"
                  accept="image/*"
                  onChange={handlePictureChange}
                  className="w-full border border-gray-300 rounded-lg p-2"
                />

                <p className="text-sm text-gray-500 mt-1">
                  Upload a JPG, PNG or other image (maximum 5 MB).
                </p>

                {fieldErrors.profile_picture && (
                  <p className="text-sm text-red-600 mt-1">
                    {fieldErrors.profile_picture}
                  </p>
                )}

                {picturePreview && (
                  <div className="mt-4">
                    <p className="text-sm font-medium mb-2">
                      Picture preview
                    </p>

                    <img
                      src={picturePreview}
                      alt="Business profile preview"
                      className="h-28 w-28 rounded-full object-cover border border-gray-300"
                    />

                    <button
                      type="button"
                      className="text-sm text-red-600 underline mt-2"
                      onClick={() => {
                        setProfilePicture(null);
                        setPicturePreview("");
                        const input = document.getElementById("profile_picture");
                        if (input) input.value = "";
                      }}
                    >
                      Remove picture
                    </button>
                  </div>
                )}
              </div>
            </div>
          </fieldset>
        ) : (
          /* Farmer details */
          <fieldset className="mt-4 border-0 border-t border-gray-200 pt-4">
            <legend className="pr-2 font-bold">Farm location</legend>

            <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
              <FormField
                label="Village / location"
                name="location"
                value={form.location}
                onChange={handleChange}
                error={fieldErrors.location}
              />

              <FormField
                label="District"
                name="district"
                value={form.district}
                onChange={handleChange}
                error={fieldErrors.district}
              />
            </div>
          </fieldset>
        )}

        {/* Submit */}
        <button
          className="btn primary w-full mt-4"
          type="submit"
          disabled={submitting}
        >
          {submitting ? "Creating account..." : "Create account"}
        </button>

        <p className="mt-4">
          Already registered?{" "}
          <Link to="/login" className="link underline">
            Sign in
          </Link>
        </p>
      </form>
    </div>
  );
}
