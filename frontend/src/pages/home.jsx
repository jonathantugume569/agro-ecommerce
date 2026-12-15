import {
  ArrowRightIcon,
  BugIcon,
  CaretDownIcon,
  CaretLeftIcon,
  CaretRightIcon,
  ChartBarIcon,
  CowIcon,
  DropIcon,
  MapPinIcon,
  MapTrifoldIcon,
  PlantIcon,
  SealCheckIcon,
  ShowerIcon,
  SquaresFourIcon,
  StorefrontIcon,
  TagIcon,
  WarehouseIcon,
  WrenchIcon,
  XIcon,
} from "@phosphor-icons/react";
import { useEffect, useMemo, useRef, useState } from "react";
import Skeleton from "react-loading-skeleton";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import DropDown from "../components/dropdown";
import Lister from "../components/lister";
import AgroMap from "../components/map";
import { useApp } from "../contexts/appContext";

const CATEGORY_ICONS = {
  PlantIcon: <PlantIcon />,
  WrenchIcon: <WrenchIcon />,
  DropIcon: <DropIcon />,
  BugIcon: <BugIcon />,
  ShowerIcon: <ShowerIcon />,
  CowIcon: <CowIcon />,
  WarehouseIcon: <WarehouseIcon />,
  ChartBarIcon: <ChartBarIcon />,
};

function HomePage() {
  const sortOptions = [
    { label: "Newest Arrivals", value: "-created_at" },
    { label: "Price: Low to High", value: "price" },
    { label: "Price: High to Low", value: "-price" },
    { label: "Most Stock", value: "-stock_quantity" },
  ];

  const { categories, products, dealerships, isInitializing, refreshCatalog } =
    useApp();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const routedCategory = searchParams.get("category");

  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedSubcategory, setSelectedSubcategory] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [ordering, setOrdering] = useState("-created_at");
  const [viewMode, setViewMode] = useState("grid");
  const [isFiltering, setIsFiltering] = useState(false);

  useEffect(() => {
    if (!routedCategory || categories.length === 0) return;

    const category = categories.find((item) => item.slug === routedCategory);
    const parent = category
      ? category
      : categories.find((item) =>
          (item.subcategories || []).some(
            (subcategory) => subcategory.slug === routedCategory,
          ),
        );
    if (!parent) return;

    const subcategory =
      parent === category
        ? null
        : parent.subcategories.find((item) => item.slug === routedCategory);
    setSelectedCategory(parent);
    setSelectedSubcategory(subcategory || null);
    refreshCatalog({ category: routedCategory, ordering });
  }, [categories.length, ordering, refreshCatalog, routedCategory]);

  const categoryScrollRef = useRef(null);
  const dealerScrollRef = useRef(null);

  const scrollRow = (ref, direction) => {
    ref.current?.scrollBy({
      left: direction * 260,
      behavior: "smooth",
    });
  };

  const applyFilters = async ({
    categoryObj = selectedCategory,
    subObj = selectedSubcategory,
    search = searchQuery,
    order = ordering,
  } = {}) => {
    setIsFiltering(true);
    try {
      const categorySlug = subObj?.slug || categoryObj?.slug || undefined;

      await refreshCatalog({
        category: categorySlug,
        search: search.trim() || undefined,
        ordering: order,
      });
    } finally {
      setIsFiltering(false);
    }
  };

  const handleCategoryClick = (category) => {
    const isSame = selectedCategory?.id === category.id;
    const nextCat = isSame ? null : category;
    setSelectedCategory(nextCat);
    setSelectedSubcategory(null);
    setSearchParams(nextCat ? { category: nextCat.slug } : {});
    applyFilters({ categoryObj: nextCat, subObj: null });
  };

  const handleSubcategoryClick = (subcategory) => {
    const isSame = selectedSubcategory?.id === subcategory.id;
    const nextSub = isSame ? null : subcategory;
    setSelectedSubcategory(nextSub);
    setSearchParams({
      category: (nextSub || selectedCategory)?.slug || "",
    });
    applyFilters({ categoryObj: selectedCategory, subObj: nextSub });
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    applyFilters();
  };

  const handleSortChange = (val) => {
    const nextOrder = typeof val === "object" ? val.value : val;
    setOrdering(nextOrder);
    applyFilters({ order: nextOrder });
  };

  const dealershipMarkers = useMemo(
    () =>
      (dealerships || [])
        .filter((d) => d.latitude != null && d.longitude != null)
        .map((d) => ({
          id: d.id,
          lat: d.latitude,
          lng: d.longitude,
          label: `${d.name}${d.location_label ? ` — ${d.location_label}` : ""}`,
          to: `/dealers/${d.id}`,
        })),
    [dealerships],
  );

  return (
    <section className="m-4 flex flex-col gap-4">
      {/* Banner */}
      <div className="relative mb-4 h-80 w-full overflow-hidden rounded-2xl">
        <img
          src="/img/banner.jpeg"
          alt="Banner"
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 flex flex-col items-center justify-center space-y-6 bg-linear-to-t from-black to-black/15 p-6 text-center sm:space-y-8 sm:p-8">
          <h1 className="max-w-4xl text-3xl font-bold text-white sm:text-4xl md:text-5xl">
            Find the best products for your farm
          </h1>
          <div className="flex items-center tracking-tighter! text-white/80">
            <SealCheckIcon
              size={20}
              weight="fill"
              className="mr-1 inline-block"
            />
            <span>All dealers are verified</span>
          </div>
          <form
            onSubmit={handleSearchSubmit}
            className="flex w-full gap-2 rounded-2xl border border-white/15 bg-white/20 p-3 shadow-lg backdrop-blur-md md:max-w-4xl"
          >
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search for products or dealers..."
              className="min-w-0 flex-1 rounded-lg bg-white/95 p-2 text-gray-900 outline-none"
            />
            {/* {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  applyFilters({ search: "" });
                }}
                className="btn-secondary py-2!"
              >
                <XIcon size={16} />
              </button>
            )} */}
            <button
              type="submit"
              className="btn-primary"
            >
              <span>Search</span>
            </button>
          </form>
        </div>
      </div>

      {/* Categories */}
      <div className="surface-container flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-gray-300 pb-4">
          <h3>Categories</h3>
          <Link to="/categories" className="btn-text">
            View all
            <ArrowRightIcon size={16} />
          </Link>
        </div>

        <div className="relative flex items-center">
          <button
            type="button"
            aria-label="Scroll categories left"
            onClick={() => scrollRow(categoryScrollRef, -1)}
            className="absolute left-0 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white/95 text-slate-700 shadow-sm backdrop-blur-xs hover:bg-slate-100"
          >
            <CaretLeftIcon size={16} weight="bold" />
          </button>

          <div
            ref={categoryScrollRef}
            className="scrollbar-none flex w-full gap-2 overflow-x-auto px-9 [&::-webkit-scrollbar]:hidden"
          >
            {isInitializing && categories.length === 0
              ? Array.from({ length: 8 }).map((_, idx) => (
                  <Skeleton
                    key={idx}
                    width={116}
                    height={36}
                    borderRadius={8}
                    containerClassName="shrink-0"
                  />
                ))
              : categories.map((category) => {
                  const isSelected = selectedCategory?.id === category.id;
                  const icon = CATEGORY_ICONS[category.icon_name] || (
                    <TagIcon />
                  );

                  return (
                    <button
                      key={category.id}
                      type="button"
                      onClick={() => handleCategoryClick(category)}
                      className={`btn-text shrink-0 justify-between! ${
                        isSelected
                          ? "bg-slate-300! text-slate-900! hover:bg-slate-300!"
                          : ""
                      }`}
                    >
                      <div className="flex items-center space-x-2">
                        {icon}
                        <span>{category.name}</span>
                      </div>
                      {isSelected ? (
                        <CaretDownIcon
                          size={16}
                          weight="bold"
                          className="ml-1 text-slate-700"
                        />
                      ) : (
                        <CaretRightIcon
                          size={16}
                          weight="bold"
                          className="ml-1 text-slate-400"
                        />
                      )}
                    </button>
                  );
                })}
          </div>

          <button
            type="button"
            aria-label="Scroll categories right"
            onClick={() => scrollRow(categoryScrollRef, 1)}
            className="absolute right-0 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white/95 text-slate-700 shadow-sm backdrop-blur-xs hover:bg-slate-100"
          >
            <CaretRightIcon size={16} weight="bold" />
          </button>
        </div>

        {selectedCategory && (
          <div className="flex flex-wrap content-start items-start gap-2 border-t border-gray-300 pt-4">
            <button
              type="button"
              onClick={() => {
                setSelectedCategory(null);
                setSelectedSubcategory(null);
                setSearchParams({});
                applyFilters({ categoryObj: null, subObj: null });
              }}
              className="rounded-full bg-slate-100 px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-300"
            >
              <XIcon size={14} weight="bold" />
              <span>Clear</span>
            </button>
            {(selectedCategory.subcategories || []).map((subcategory) => {
              const isSubActive = selectedSubcategory?.id === subcategory.id;
              return (
                <button
                  key={subcategory.id}
                  type="button"
                  onClick={() => handleSubcategoryClick(subcategory)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium ${
                    isSubActive
                      ? "bg-slate-800 text-white hover:bg-slate-900!"
                      : "bg-slate-100 text-slate-800 hover:bg-slate-300"
                  }`}
                >
                  <span>{subcategory.name}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Dealerships Strip */}
      <div className="surface-container mb-4 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2 border-b border-gray-300 pb-4">
          <h3>Dealerships</h3>

          <div className="flex items-center gap-2">
            <Link
              to="/dealers"
              className="btn-text flex items-center gap-1.5 px-3 py-1.5 text-slate-700"
            >
              <span>View all dealers</span>
              <ArrowRightIcon size={15} />
            </Link>

            <button
              type="button"
              aria-label="Scroll dealerships left"
              onClick={() => scrollRow(dealerScrollRef, -1)}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
            >
              <CaretLeftIcon size={15} weight="bold" />
            </button>
            <button
              type="button"
              aria-label="Scroll dealerships right"
              onClick={() => scrollRow(dealerScrollRef, 1)}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
            >
              <CaretRightIcon size={15} weight="bold" />
            </button>
          </div>
        </div>

        <div
          ref={dealerScrollRef}
          className="scrollbar-none flex gap-3 overflow-x-auto pb-1 [&::-webkit-scrollbar]:hidden"
        >
          {isInitializing && dealerships.length === 0
            ? Array.from({ length: 5 }).map((_, idx) => (
                <div
                  key={idx}
                  className="flex w-68 shrink-0 items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3"
                >
                  <Skeleton width={48} height={48} borderRadius={12} />
                  <div className="min-w-0 flex-1">
                    <Skeleton width="80%" height={14} />
                    <Skeleton width="60%" height={12} className="mt-1" />
                    <Skeleton width="45%" height={11} className="mt-1" />
                  </div>
                </div>
              ))
            : dealerships.slice(0, 15).map((dealer) => (
                <button
                  key={dealer.id}
                  type="button"
                  onClick={() => navigate(`/dealers/${dealer.id}`)}
                  className="flex w-68 shrink-0 items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-left transition-all hover:border-slate-300 hover:bg-white"
                >
                  {dealer.logo ? (
                    <img
                      src={dealer.logo}
                      alt={dealer.name}
                      className="h-12 w-12 shrink-0 rounded-xl object-cover"
                    />
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-200 text-slate-700">
                      <StorefrontIcon size={22} />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1">
                      <span className="truncate text-sm font-semibold text-slate-900">
                        {dealer.name}
                      </span>
                      <SealCheckIcon
                        size={15}
                        weight="fill"
                        className="shrink-0 text-slate-600"
                      />
                    </div>
                    <div className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                      <MapPinIcon size={13} className="shrink-0" />
                      <span className="truncate">
                        {dealer.location_label || "Uganda"}
                      </span>
                    </div>
                    <span className="mt-1 inline-block text-[11px] font-medium text-slate-700">
                      Visit shop →
                    </span>
                  </div>
                </button>
              ))}
        </div>
      </div>

      {/* Marketplace Catalog / Leaflet Map Explorer */}
      <div className="surface-container flex flex-col gap-4">
        {/* 2 rows on mobile (Row 1: Title + View Tabs, Row 2: Sort), single row on md+ */}
        <div className="flex flex-col gap-3 border-b border-gray-300 pb-4 md:flex-row md:items-center md:justify-between">
          <div className="flex min-w-0 items-center justify-between gap-3 md:flex-1">
            <h3 className="truncate">
              {selectedSubcategory?.name ||
                selectedCategory?.name ||
                "All Products"}
            </h3>

            <div className="inline-flex shrink-0 rounded-xl border border-slate-200 bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  viewMode === "grid"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <SquaresFourIcon size={15} weight="bold" />
                <span>Grid</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("map")}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  viewMode === "map"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <MapTrifoldIcon size={15} weight="bold" />
                <span>Map ({dealershipMarkers.length})</span>
              </button>
            </div>
          </div>

          {viewMode === "grid" && (
            <div className="flex items-center justify-between gap-2 md:justify-end">
              <span className="shrink-0 text-xs font-semibold text-slate-600">
                Sort by
              </span>
              <div className="w-full sm:w-52 md:w-48">
                <DropDown
                  placeholder="Sort by"
                  options={sortOptions}
                  value={ordering}
                  onChange={handleSortChange}
                />
              </div>
            </div>
          )}
        </div>

        {/* Content: Grid or Leaflet Map */}
        {viewMode === "map" ? (
          <AgroMap
            mode="view"
            markers={dealershipMarkers}
            heightClass="h-112 md:h-136"
          />
        ) : (
          <Lister
            type="products"
            items={products}
            isLoading={isInitializing || isFiltering}
          />
        )}
      </div>
    </section>
  );
}

export default HomePage;