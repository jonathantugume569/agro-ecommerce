import {
  CaretDownIcon,
  ListIcon,
  ShoppingCartIcon,
  UserCircleDashedIcon,
  XIcon,
} from "@phosphor-icons/react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { useApp } from "../contexts/appContext";
import AuthModal from "./authModal";

const navItems = [
  {
    label: "Home",
    children: [
      { to: "/", label: "Products", end: true },
      { to: "/dealers", label: "Dealers", end: true },
      { to: "/categories", label: "Categories", end: true },
      { to: "/dashboard", label: "Dashboard", end: true },
    ],
  },
  {
    label: "Dashboard",
    children: [
      { to: "/dashboard", label: "Overview", end: true },
      { to: "/dashboard/orders", label: "Orders", end: true },
      { to: "/dashboard/deliveries", label: "Deliveries", end: true },
    ],
  },
  {
    label: "Contact Us",
    children: [
      {
        to: "mailto:info@agroecom.com",
        label: "Email",
        end: true,
        external: true,
      },
      { to: "tel:+1234567890", label: "Phone", end: true, external: true },
    ],
  },
];

function Header() {
  const { user, logout, cartCount, openModal, closeModal } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);
  const [openDropdown, setOpenDropdown] = useState(null);
  const { pathname } = useLocation();
  const navRef = useRef(null);
  const profileRef = useRef(null);
  const navigate = useNavigate();
  const profileName =
    [user?.first_name, user?.last_name].filter(Boolean).join(" ") ||
    user?.username ||
    "";
  const initials = profileName
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const handleOpenLogin = () => {
    openModal({
      title: "Welcome to AgroEcom",
      description: "Sign in or create an account to continue.",
      size: "md",
      content: <AuthModal onSuccess={closeModal} />,
    });
  };

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setOpenDropdown(null);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const isDashboard = pathname?.includes("/dashboard");

  useEffect(() => {
    setOpenDropdown(null);
  }, [pathname]);

  return (
    <header className="h-16 border-b border-gray-300 bg-white">
      <section
        className={`mx-auto flex h-full items-center justify-between px-4 xl:px-0 ${
          isDashboard ? "" : "max-w-7xl"
        }`}
      >
        {/* Left Side */}
        <div className="flex items-center">
          <NavLink to="/" className="flex items-center space-x-2">
            <img
              src="/img/logo.png"
              alt="AgroEcom Logo"
              className="h-12 w-auto"
            />
            <div className="flex items-center space-x-1 text-2xl leading-none font-bold tracking-tight">
              <span className="text-gray-900">Agro</span>
              <span className="text-green-600">Ecom</span>
            </div>
          </NavLink>

          <nav
            ref={navRef}
            className="ml-8 hidden items-center space-x-6 border-l border-gray-300 pl-8 font-semibold text-gray-600 md:flex"
          >
            {navItems.map(({ label, children }) => {
              const isOpen = openDropdown === label;
              const isGroupActive = children.some(
                (child) =>
                  !child.external &&
                  (child.end
                    ? pathname === child.to
                    : pathname.startsWith(child.to)),
              );

              return (
                <div key={label} className="relative">
                  <div
                    role="button"
                    tabIndex={0}
                    aria-expanded={isOpen}
                    onClick={() =>
                      setOpenDropdown((prev) => (prev === label ? null : label))
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setOpenDropdown((prev) =>
                          prev === label ? null : label,
                        );
                      } else if (e.key === "Escape") {
                        setOpenDropdown(null);
                      }
                    }}
                    className={`flex cursor-pointer select-none items-center justify-center space-x-1 transition-colors ${
                      isGroupActive || isOpen
                        ? "text-green-700"
                        : "text-gray-800 hover:text-green-700"
                    }`}
                  >
                    <span className="font-medium text-sm">{label}</span>
                    <CaretDownIcon
                      className={`ml-1 h-3 w-3 transition-transform duration-150 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </div>

                  {isOpen && (
                    <div className="surface-card absolute left-0 top-full z-50 mt-2 min-w-44 p-1.5 shadow-lg">
                      {children.map((child) =>
                        child.external ? (
                          <a
                            key={child.label}
                            href={child.to}
                            onClick={() => setOpenDropdown(null)}
                            className="block rounded-lg px-3 py-2 text-sm font-medium text-gray-800 transition-colors hover:bg-gray-100 hover:text-green-700"
                          >
                            {child.label}
                          </a>
                        ) : (
                          <NavLink
                            key={child.to}
                            to={child.to}
                            end={child.end}
                            onClick={() => setOpenDropdown(null)}
                            className={({ isActive }) =>
                              `block rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                                isActive
                                  ? "bg-green-50 font-semibold text-green-700"
                                  : "text-gray-800 hover:bg-gray-100 hover:text-green-700"
                              }`
                            }
                          >
                            {child.label}
                          </NavLink>
                        ),
                      )}
                    </div>
                  )}
                </div>
              );
            })}
            <NavLink
              to="/dashboard/orders"
              className={({ isActive }) =>
                `text-sm font-medium transition-colors ${
                  isActive
                    ? "text-green-700"
                    : "text-gray-800 hover:text-green-700"
                }`
              }
            >
              Orders
            </NavLink>
          </nav>
        </div>

        {/* Right Side */}
        <div className="flex items-center space-x-3">
          <button
            type="button"
            className="btn-text md:hidden"
            onClick={() => navigate("/cart")}
          >
            <ShoppingCartIcon />
            {cartCount > 0 && <span>({cartCount})</span>}
          </button>

          <button
            type="button"
            className="btn-text md:hidden"
            onClick={() => setMenuOpen(true)}
          >
            <ListIcon />
          </button>

          <div className="hidden items-center md:flex">
            <button
              type="button"
              className="btn-text"
              onClick={() => navigate("/cart")}
            >
              <ShoppingCartIcon />
              <span>Cart{cartCount > 0 ? ` (${cartCount})` : ""}</span>
            </button>

            {user ? (
              <div ref={profileRef} className="relative">
                <button
                  type="button"
                  className="btn-text"
                  aria-expanded={profileOpen}
                  aria-label={`Account menu for ${profileName}`}
                  onClick={() => setProfileOpen((current) => !current)}
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-800 text-xs font-bold text-white">
                    {initials}
                  </span>
                  <span className="hidden max-w-36 flex-col items-start leading-tight lg:flex">
                    <span className="truncate text-sm text-gray-900">
                      {profileName}
                    </span>
                    <span className="text-xs font-medium text-gray-500">
                      {user.role}
                    </span>
                  </span>
                  <CaretDownIcon size={14} />
                </button>
                {profileOpen && (
                  <div className="surface-card absolute right-0 top-full z-50 mt-2 flex w-60 flex-col p-1.5 shadow-lg">
                    <div className="border-b border-gray-200 px-3 py-2">
                      <p className="truncate text-sm font-semibold text-gray-900">
                        {profileName}
                      </p>
                      <p className="truncate text-xs text-gray-500">
                        {user.email || user.username}
                      </p>
                      <span className="mt-2 inline-flex rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-600">
                        {user.role}
                      </span>
                    </div>
                    <div className="flex flex-col pt-4">
                      <NavLink
                        to="/dashboard"
                        onClick={() => setProfileOpen(false)}
                      >
                        <button
                          type="button"
                          className="btn-text w-full justify-start!"
                        >
                          My dashboard
                        </button>
                      </NavLink>
                      {user.role !== "ADMIN" && (
                        <NavLink
                          to="/dashboard/orders"
                          onClick={() => setProfileOpen(false)}
                        >
                          <button
                            type="button"
                            className="btn-text w-full justify-start!"
                          >
                            My orders
                          </button>
                        </NavLink>
                      )}
                      <button
                        type="button"
                        className="btn-text w-full justify-start text-rose-700"
                        onClick={() => {
                          setProfileOpen(false);
                          logout();
                        }}
                      >
                        Sign out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                className="btn-text"
                onClick={handleOpenLogin}
              >
                <UserCircleDashedIcon />
                <span>Login</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile Drawer */}
        <aside
          aria-hidden={!menuOpen}
          className={`fixed inset-0 z-50 flex flex-col overflow-hidden bg-black/50 transition-opacity duration-300 md:hidden ${
            menuOpen
              ? "pointer-events-auto opacity-100"
              : "pointer-events-none opacity-0"
          }`}
          onClick={closeMenu}
        >
          <section
            className={`flex h-full w-2/3 flex-col self-end bg-white shadow-lg transition-all duration-300 ease-out ${
              menuOpen ? "trangray-x-0" : "trangray-x-full"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-16 flex items-center justify-between border-b border-gray-300 p-4">
              <h5>Menu</h5>
              <button
                type="button"
                className="btn-text md:hidden"
                onClick={closeMenu}
              >
                <XIcon />
              </button>
            </div>

            <div className="flex flex-1 flex-col justify-start space-y-4 overflow-y-auto p-4">
              {user && (
                <div className="flex items-center gap-3 border-b border-gray-200 pb-4">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-800 text-xs font-bold text-white">
                    {initials}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-gray-900">
                      {profileName}
                    </span>
                    <span className="block text-xs text-gray-500">
                      {user.role}
                    </span>
                  </span>
                </div>
              )}
              {navItems.map(({ label, children }) => (
                <div key={label} className="flex flex-col space-y-1">
                  <h6 className="px-3 py-2 border-b border-gray-200">
                    {label}
                  </h6>
                  {children.map((child) =>
                    child.external ? (
                      <a
                        key={child.label}
                        href={child.to}
                        onClick={closeMenu}
                        className="btn-text inline-flex items-center justify-start! rounded-lg p-3 text-sm font-semibold"
                      >
                        <span>{child.label}</span>
                      </a>
                    ) : (
                      <NavLink
                        key={child.to}
                        to={child.to}
                        end={child.end}
                        onClick={closeMenu}
                        className={({ isActive }) =>
                          `btn-text inline-flex items-center justify-start! rounded-lg p-3 text-sm font-semibold ${
                            isActive ? "text-green-700!" : ""
                          }`
                        }
                      >
                        <span>{child.label}</span>
                      </NavLink>
                    ),
                  )}
                </div>
              ))}
            </div>

            <div className="flex items-center space-x-4 border-t border-gray-300 p-4">
              <button
                type="button"
                className="btn-secondary flex-1!"
                onClick={closeMenu}
              >
                <span>Close</span>
              </button>

              {user ? (
                <button
                  type="button"
                  className="btn-secondary flex-1!"
                  onClick={() => {
                    closeMenu();
                    logout();
                  }}
                >
                  <span>Logout</span>
                </button>
              ) : (
                <button
                  type="button"
                  className="btn-secondary flex-1!"
                  onClick={() => {
                    closeMenu();
                    handleOpenLogin();
                  }}
                >
                  <span>Login</span>
                </button>
              )}
            </div>
          </section>
        </aside>
      </section>
    </header>
  );
}

export default Header;
