import {
  CaretDownIcon,
  ListIcon,
  MagnifyingGlassIcon,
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
      { to: "/testimonials", label: "Testimonials", end: true },
    ],
  },
  {
    label: "Dashboard",
    children: [
      { to: "/dashboard", label: "Overview", end: true },
      { to: "/dashboard/orders", label: "Orders", end: true },
      { to: "/dashboard/deliveries", label: "Deliveries", end: true },
      { to: "/dashboard/verification", label: "Verifications", end: true },
    ],
  },
  {
    label: "Contact Us",
    children: [
      { to: "mailto:info@agroecom.com", label: "Email", end: true, external: true },
      { to: "tel:+1234567890", label: "Phone", end: true, external: true },
    ],
  },
];

function SearchModalForm({ onDone }) {
  const { refreshCatalog } = useApp();
  const [term, setTerm] = useState("");

  const handleSearch = async (e) => {
    e.preventDefault();
    await refreshCatalog({ search: term.trim() || undefined });
    onDone();
  };

  return (
    <form onSubmit={handleSearch} className="flex gap-2">
      <input
        type="text"
        autoFocus
        value={term}
        onChange={(e) => setTerm(e.target.value)}
        placeholder="Search seeds, tools, fertilizers, dealers..."
        className="flex-1"
      />
      <button type="submit" className="btn-primary">
        <span>Search</span>
      </button>
    </form>
  );
}

function Header() {
  const { user, logout, cartCount, openModal, closeModal } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);
  const [openDropdown, setOpenDropdown] = useState(null);
  const { pathname } = useLocation();
  const navRef = useRef(null);
  const navigate = useNavigate();

  const handleOpenLogin = () => {
    openModal({
      title: "Welcome to AgroEcom",
      description: "Sign in or create an account to continue.",
      size: "md",
      content: <AuthModal onSuccess={closeModal} />,
    });
  };

  const handleOpenSearch = () => {
    openModal({
      title: "Search Marketplace",
      size: "md",
      content: (
        <SearchModalForm
          onDone={() => {
            closeModal();
            if (pathname !== "/") navigate("/");
          }}
        />
      ),
    });
  };

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    setOpenDropdown(null);
  }, [pathname]);

  return (
    <header className="h-16 border-b border-gray-300 bg-white">
      <section className="mx-auto flex h-full max-w-7xl items-center justify-between px-4 xl:px-0">
        {/* Left Side */}
        <div className="flex items-center">
          <NavLink to="/" className="flex items-center space-x-2">
            <img
              src="/img/logo.png"
              alt="AgroEcom Logo"
              className="h-12 w-auto"
            />
            <div className="flex items-center space-x-1 font-serif! text-2xl leading-none font-bold tracking-tight">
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
                    <div className="rounded-lg surface-card absolute left-0 top-full z-50 mt-3 min-w-44 p-1.5 shadow-lg">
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
                  isActive ? "text-green-700" : "text-gray-800 hover:text-green-700"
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
              <button type="button" className="btn-secondary" onClick={logout}>
                <span>Logout</span>
              </button>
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
              menuOpen ? "translate-x-0" : "translate-x-full"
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