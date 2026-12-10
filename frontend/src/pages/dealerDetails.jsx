import {
  ArrowLeftIcon,
  MagnifyingGlassIcon,
  MapPinIcon,
  SealCheckIcon,
  StorefrontIcon,
  XIcon,
} from "@phosphor-icons/react";
import { useEffect, useMemo, useState } from "react";
import Skeleton from "react-loading-skeleton";
import { Link, useParams } from "react-router-dom";
import DropDown from "../components/dropdown";
import Lister from "../components/lister";
import AgroMap from "../components/map";
import { useApp } from "../contexts/appContext";
import { fetchDealershipById, fetchProducts } from "../services/requests";

const extractList = (res) => (Array.isArray(res) ? res : res?.results || []);

function DealerDetails() {
  const { id } = useParams();
  const { dealerships } = useApp();

  const cachedDealer = useMemo(
    () => (dealerships || []).find((d) => String(d.id) === String(id)) || null,
    [dealerships, id],
  );

  const [dealer, setDealer] = useState(cachedDealer);
  const [dealerProducts, setDealerProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [sortBy, setSortBy] = useState("-created_at");
  const [showMap, setShowMap] = useState(false);

  const sortOptions = [
    { label: "Newest", value: "-created_at" },
    { label: "Price: Low–High", value: "price" },
    { label: "Price: High–Low", value: "-price" },
    { label: "Most Stock", value: "-stock_quantity" },
  ];

  useEffect(() => {
    if (!id) return;
    let active = true;
    setIsLoading(true);

    Promise.all([
      fetchDealershipById(id),
      fetchProducts({ dealership: id }),
    ])
      .then(([dealerData, productsData]) => {
        if (!active) return;
        setDealer(dealerData);
        setDealerProducts(extractList(productsData));
      })
      .catch(() => {
        if (!active) return;
        setDealer(cachedDealer);
        setDealerProducts([]);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, cachedDealer]);

  const categoryOptions = useMemo(() => {
    const cats = Array.from(
      new Set(dealerProducts.map((p) => p.category_name).filter(Boolean)),
    ).sort((a, b) => a.localeCompare(b));

    return [
      { label: "All Categories", value: "ALL" },
      ...cats.map((c) => ({ label: c, value: c })),
    ];
  }, [dealerProducts]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = dealerProducts.filter((p) => {
      if (selectedCategory !== "ALL" && p.category_name !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        p.name?.toLowerCase().includes(q) ||
        p.description?.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "price") {
        return (Number(a.price) || 0) - (Number(b.price) || 0);
      }
      if (sortBy === "-price") {
        return (Number(b.price) || 0) - (Number(a.price) || 0);
      }
      if (sortBy === "-stock_quantity") {
        return (b.stock_quantity || 0) - (a.stock_quantity || 0);
      }
      return new Date(b.created_at || 0) - new Date(a.created_at || 0);
    });
  }, [dealerProducts, searchQuery, selectedCategory, sortBy]);

  if (isLoading && !dealer) {
    return (
      <section className="m-4 flex flex-col gap-4">
        <div className="surface-container">
          <div className="surface-card flex items-center gap-4 p-6">
            <Skeleton width={72} height={72} borderRadius={16} />
            <div className="flex-1 space-y-2">
              <Skeleton width="40%" height={24} />
              <Skeleton width="25%" height={14} />
              <Skeleton width="65%" height={14} />
            </div>
          </div>
        </div>
        <div className="surface-container">
          <Lister type="products" items={[]} isLoading skeletonCount={4} />
        </div>
      </section>
    );
  }

  if (!dealer) {
    return (
      <section className="m-4">
        <div className="surface-container flex flex-col items-start gap-3">
          <h3>Dealer not found</h3>
          <Link to="/dealers" className="btn-primary">
            <ArrowLeftIcon size={16} weight="bold" />
            <span>Dealers</span>
          </Link>
        </div>
      </section>
    );
  }

  const isVerified =
    dealer.is_active || dealer.verification_status === "APPROVED";
  const hasCoordinates = dealer.latitude != null && dealer.longitude != null;
  const contactPhone = dealer.phone_number || dealer.contact_phone;

  return (
    <section className="m-4 flex flex-col gap-4">
      <div className="surface-container flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <Link to="/dealers" className="btn-text px-2! py-1.5!">
            <ArrowLeftIcon size={16} weight="bold" />
            <span>Dealers</span>
          </Link>

          {hasCoordinates && (
            <button
              type="button"
              onClick={() => setShowMap((prev) => !prev)}
              className="btn-secondary py-2!"
            >
              <span>{showMap ? "Hide Map" : "Map"}</span>
            </button>
          )}
        </div>

        <div className="surface-card flex flex-col gap-4 p-6">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div className="flex items-start gap-4">
              {dealer.logo ? (
                <img
                  src={dealer.logo}
                  alt={dealer.name}
                  className="h-18 w-18 shrink-0 rounded-2xl border border-gray-200 object-cover"
                />
              ) : (
                <div className="flex h-18 w-18 shrink-0 items-center justify-center rounded-2xl bg-green-50 text-green-700">
                  <StorefrontIcon size={30} />
                </div>
              )}

              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-1.5">
                  <h2 className="font-sans! text-2xl font-bold text-gray-900">
                    {dealer.name}
                  </h2>
                  {isVerified && (
                    <SealCheckIcon
                      size={18}
                      weight="fill"
                      className="shrink-0 text-green-600"
                    />
                  )}
                </div>

                <div className="flex items-center gap-1 text-sm text-gray-500">
                  <MapPinIcon size={14} className="shrink-0" />
                  <span>{dealer.location_label || "Uganda"}</span>
                </div>

                {dealer.description && (
                  <p className="mt-1 max-w-2xl text-sm text-gray-600">
                    {dealer.description}
                  </p>
                )}
              </div>
            </div>

            {contactPhone && (
              <a
                href={`tel:${contactPhone}`}
                className="btn-primary self-start rounded-lg px-4 py-2.5 text-sm font-semibold md:self-center"
              >
                {contactPhone}
              </a>
            )}
          </div>

          {showMap && hasCoordinates && (
            <div className="border-t border-gray-200 pt-4">
              <AgroMap
                mode="view"
                markers={[
                  {
                    id: dealer.id,
                    lat: dealer.latitude,
                    lng: dealer.longitude,
                    label: dealer.name,
                  },
                ]}
              />
            </div>
          )}
        </div>
      </div>

      <div className="surface-container flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-gray-300 pb-4">
          <h3>Products ({filteredProducts.length})</h3>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-6">
            <MagnifyingGlassIcon
              size={16}
              className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-gray-400"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products..."
              className="pl-10! pr-9!"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchQuery("")}
                className="btn-text absolute top-1/2 right-1.5 -translate-y-1/2 p-1.5!"
              >
                <XIcon size={14} weight="bold" />
              </button>
            )}
          </div>

          <div className="md:col-span-3">
            <DropDown
              placeholder="Category"
              options={categoryOptions}
              value={selectedCategory}
              onChange={(val) =>
                setSelectedCategory(typeof val === "object" ? val.value : val)
              }
            />
          </div>

          <div className="md:col-span-3">
            <DropDown
              placeholder="Sort by"
              options={sortOptions}
              value={sortBy}
              onChange={(val) =>
                setSortBy(typeof val === "object" ? val.value : val)
              }
            />
          </div>
        </div>

        <Lister
          type="products"
          items={filteredProducts}
          isLoading={isLoading}
          skeletonCount={4}
        />
      </div>
    </section>
  );
}

export default DealerDetails;