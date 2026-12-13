import {
  MagnifyingGlassIcon,
  MapPinIcon,
  SealCheckIcon,
  StorefrontIcon,
  XIcon,
} from "@phosphor-icons/react";
import { useMemo, useState } from "react";
import Skeleton from "react-loading-skeleton";
import { useNavigate } from "react-router-dom";
import DropDown from "../components/dropdown";
import AgroMap from "../components/map";
import { useApp } from "../contexts/appContext";

function DealersPage() {
  const { dealerships, products, isInitializing } = useApp();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedHub, setSelectedHub] = useState("ALL");
  const [sortBy, setSortBy] = useState("name_asc");
  const [viewMode, setViewMode] = useState("grid");

  const sortOptions = [
    { label: "Name: A–Z", value: "name_asc" },
    { label: "Name: Z–A", value: "name_desc" },
    { label: "Most Products", value: "products_desc" },
    { label: "Newest", value: "newest" },
  ];

  const productCountByDealer = useMemo(() => {
    const counts = {};
    for (const p of products || []) {
      if (p.dealership) counts[p.dealership] = (counts[p.dealership] || 0) + 1;
    }
    return counts;
  }, [products]);

  const hubOptions = useMemo(() => {
    const hubs = Array.from(
      new Set((dealerships || []).map((d) => d.location_label).filter(Boolean)),
    ).sort((a, b) => a.localeCompare(b));

    return [
      { label: "All Locations", value: "ALL" },
      ...hubs.map((hub) => ({ label: hub, value: hub })),
    ];
  }, [dealerships]);

  const filteredDealerships = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = (dealerships || []).filter((d) => {
      if (selectedHub !== "ALL" && d.location_label !== selectedHub)
        return false;
      if (!q) return true;
      return (
        d.name?.toLowerCase().includes(q) ||
        d.location_label?.toLowerCase().includes(q) ||
        d.description?.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "name_asc")
        return (a.name || "").localeCompare(b.name || "");
      if (sortBy === "name_desc")
        return (b.name || "").localeCompare(a.name || "");
      if (sortBy === "products_desc") {
        return (
          (productCountByDealer[b.id] || 0) - (productCountByDealer[a.id] || 0)
        );
      }
      return new Date(b.created_at || 0) - new Date(a.created_at || 0);
    });
  }, [dealerships, searchQuery, selectedHub, sortBy, productCountByDealer]);

  const dealershipMarkers = useMemo(
    () =>
      filteredDealerships
        .filter((d) => d.latitude != null && d.longitude != null)
        .map((d) => ({
          id: d.id,
          lat: d.latitude,
          lng: d.longitude,
          label: d.name,
        })),
    [filteredDealerships],
  );

  return (
    <section className="m-4 flex flex-col gap-4">
      <div className="surface-container flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-gray-300 pb-4">
          <h3>Dealers ({filteredDealerships.length})</h3>

          <div className="inline-flex rounded-xl border border-gray-200 bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                viewMode === "grid"
                  ? "bg-white text-gray-900 shadow-xs"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              Grid
            </button>
            <button
              type="button"
              onClick={() => setViewMode("map")}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                viewMode === "map"
                  ? "bg-white text-green-700 shadow-xs"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              Map
            </button>
          </div>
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
              placeholder="Search dealers..."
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
              placeholder="Location"
              options={hubOptions}
              value={selectedHub}
              onChange={(val) =>
                setSelectedHub(typeof val === "object" ? val.value : val)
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
      </div>

      <div className="surface-container">
        {isInitializing && dealerships.length === 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div key={idx} className="surface-card flex flex-col gap-3 p-4">
                <div className="flex items-center gap-3">
                  <Skeleton width={48} height={48} borderRadius={12} />
                  <div className="flex-1">
                    <Skeleton width="75%" height={16} />
                    <Skeleton width="50%" height={12} className="mt-1" />
                  </div>
                </div>
                <Skeleton count={2} height={11} />
              </div>
            ))}
          </div>
        ) : filteredDealerships.length === 0 ? (
          <div className="surface-card flex flex-col items-center gap-2 p-8 text-center text-gray-500">
            <p className="font-semibold text-gray-800">No dealers found</p>
            {(searchQuery || selectedHub !== "ALL") && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedHub("ALL");
                }}
                className="btn-secondary"
              >
                <span>Reset</span>
              </button>
            )}
          </div>
        ) : viewMode === "map" ? (
          <AgroMap mode="view" markers={dealershipMarkers} />
        ) : (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h5>Results</h5>
              <button
                type="button"
                onClick={() => navigate("/dealers/map")}
                className="btn-text text-xs text-green-700 hover:bg-transparent"
              >
                View on map
              </button>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {filteredDealerships.map((dealer) => {
                const isVerified =
                  dealer.is_active || dealer.verification_status === "APPROVED";
                const count = productCountByDealer[dealer.id] || 0;

                return (
                  <article
                    key={dealer.id}
                    onClick={() => navigate(`/dealers/${dealer.id}`)}
                    className="surface-card flex cursor-pointer flex-col justify-between p-4 transition-transform duration-200 hover:scale-102"
                  >
                    <div>
                      <div className="flex items-center gap-3">
                        {dealer.logo ? (
                          <img
                            src={dealer.logo}
                            alt={dealer.name}
                            className="h-12 w-12 shrink-0 rounded-xl object-cover"
                          />
                        ) : (
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-green-50 text-green-700">
                            <StorefrontIcon size={22} />
                          </div>
                        )}

                        <div className="min-w-0">
                          <div className="flex items-center gap-1">
                            <p className="truncate font-semibold text-gray-900">
                              {dealer.name}
                            </p>
                            {isVerified && (
                              <SealCheckIcon
                                size={15}
                                weight="fill"
                                className="shrink-0 text-green-600"
                              />
                            )}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1 text-xs text-gray-500">
                            <MapPinIcon size={13} className="shrink-0" />
                            <span className="truncate">
                              {dealer.location_label || "Uganda"}
                            </span>
                          </div>
                        </div>
                      </div>

                      {dealer.description && (
                        <p className="mt-3 line-clamp-2 text-xs text-gray-500">
                          {dealer.description}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3 text-xs text-gray-500">
                      <span>
                        {count} {count === 1 ? "item" : "items"}
                      </span>
                      <span className="font-medium text-green-700">
                        View shop
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export default DealersPage;
