import {
  EnvelopeSimpleIcon,
  MapPinIcon,
  PhoneIcon,
} from "@phosphor-icons/react";
import { Link } from "react-router-dom";

function Footer() {
  return (
    <footer className="mt-12 border-t border-gray-300 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-10 xl:px-0">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="flex flex-col gap-3">
            <Link to="/" className="flex items-center space-x-2">
              <img
                src="/img/logo.png"
                alt="AgroEcom Logo"
                className="h-10 w-auto"
              />
              <div className="flex items-center space-x-1 font-serif! text-xl leading-none font-bold tracking-tight">
                <span className="text-gray-900">Agro</span>
                <span className="text-green-600">Ecom</span>
              </div>
            </Link>
            <p className="text-sm leading-relaxed text-gray-500">
              Connecting farmers directly with verified agricultural input
              dealers across Uganda.
            </p>
          </div>

          {/* Marketplace */}
          <div className="flex flex-col gap-2.5">
            <h6 className="font-sans! text-xs font-semibold uppercase tracking-wider text-gray-900">
              Marketplace
            </h6>
            <nav className="flex flex-col gap-2 text-sm text-gray-600">
              <Link to="/" className="transition-colors hover:text-green-700">
                Products
              </Link>
              <Link
                to="/dealers"
                className="transition-colors hover:text-green-700"
              >
                Dealers
              </Link>
              <Link
                to="/categories"
                className="transition-colors hover:text-green-700"
              >
                Categories
              </Link>
              <Link
                to="/testimonials"
                className="transition-colors hover:text-green-700"
              >
                Testimonials
              </Link>
            </nav>
          </div>

          {/* Account */}
          <div className="flex flex-col gap-2.5">
            <h6 className="font-sans! text-xs font-semibold uppercase tracking-wider text-gray-900">
              Account
            </h6>
            <nav className="flex flex-col gap-2 text-sm text-gray-600">
              <Link
                to="/dashboard"
                className="transition-colors hover:text-green-700"
              >
                Dashboard
              </Link>
              <Link
                to="/dashboard/orders"
                className="transition-colors hover:text-green-700"
              >
                My Orders
              </Link>
              <Link
                to="/dashboard/dealers"
                className="transition-colors hover:text-green-700"
              >
                Dealer Portal
              </Link>
            </nav>
          </div>

          {/* Contact */}
          <div className="flex flex-col gap-2.5">
            <h6 className="font-sans! text-xs font-semibold uppercase tracking-wider text-gray-900">
              Contact Us
            </h6>
            <div className="flex flex-col gap-2 text-sm text-gray-600">
              <a
                href="mailto:info@agroecom.com"
                className="inline-flex items-center gap-2 transition-colors hover:text-green-700"
              >
                <EnvelopeSimpleIcon size={16} className="shrink-0 text-gray-400" />
                <span>info@agroecom.com</span>
              </a>
              <a
                href="tel:+1234567890"
                className="inline-flex items-center gap-2 transition-colors hover:text-green-700"
              >
                <PhoneIcon size={16} className="shrink-0 text-gray-400" />
                <span>+123 456 7890</span>
              </a>
              <span className="inline-flex items-center gap-2 text-gray-500">
                <MapPinIcon size={16} className="shrink-0 text-gray-400" />
                <span>Kampala, Uganda</span>
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-gray-200 pt-6 text-xs text-gray-500 sm:flex-row">
          <span>
            &copy; {new Date().getFullYear()} AgroEcom. All rights reserved.
          </span>
          <div className="flex items-center gap-4">
            <Link to="/privacy" className="hover:text-gray-800">
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:text-gray-800">
              Terms of Service
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;