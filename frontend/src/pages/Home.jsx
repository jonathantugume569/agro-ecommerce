import {
  BugIcon,
  CaretDownIcon,
  CaretRightIcon,
  CaretLeftIcon,
  ChartBarIcon,
  CowIcon,
  DropIcon,
  PlantIcon,
  SealCheckIcon,
  ShowerIcon,
  WarehouseIcon,
  WrenchIcon,
  ArrowRightIcon,
  XIcon,
  SlidersHorizontalIcon,
} from "@phosphor-icons/react";
import { useState, useRef } from "react";
import Lister from "../components/lister";
import { useApp } from "../contexts/appContext";
import DropDown from "../components/dropdown";
import { Link } from "react-router-dom";

function HomePage() {
  //   const quickActions = [
  //     { label: "Sell", href: "/dashboard/dealer" },
  //     { label: "Review", href: "/tools" },
  //     { label: "Request", href: "/fertilizers" },
  //     { label: "", href: "/experts" },
  //   ];

  const categories = [
    {
      label: "Seeds",
      searchTerm: "seeds",
      icon: <PlantIcon />,
      subcategories: [
        "Vegetables",
        "Fruits",
        "Grains",
        "Trees",
        "Flowers",
        "Herbs",
        "Cash crops",
        "Tubers",
      ],
    },
    {
      label: "Tools",
      searchTerm: "tools",
      icon: <WrenchIcon />,
      subcategories: [
        "Hand tools",
        "Power tools",
        "Irrigation",
        "Harvesting",
        "Soil preparation",
        "Planting and seeding",
        "Fencing and trellising",
      ],
    },
    {
      label: "Fertilizers",
      searchTerm: "fertilizers",
      icon: <DropIcon />,
      subcategories: [
        "Organic",
        "Inorganic",
        "Slow-release",
        "Liquid",
        "Foliar",
        "Micronutrient",
      ],
    },
    {
      label: "Pesticides",
      searchTerm: "pesticides",
      icon: <BugIcon />,
      subcategories: [
        "Insecticides",
        "Herbicides",
        "Fungicides",
        "Rodenticides",
        "Nematicides",
      ],
    },
    {
      label: "Irrigation",
      searchTerm: "irrigation",
      icon: <ShowerIcon />,
      subcategories: [
        "Drip irrigation",
        "Sprinkler irrigation",
        "Surface irrigation",
        "Subsurface irrigation",
      ],
    },
    {
      label: "Livestock",
      searchTerm: "livestock",
      icon: <CowIcon />,
      subcategories: [
        "Cattle",
        "Poultry",
        "Sheep and goats",
        "Pigs",
        "Aquaculture",
      ],
    },
    {
      label: "Greenhouse",
      searchTerm: "greenhouse supplies",
      icon: <WarehouseIcon />,
      subcategories: [
        "Greenhouse structures",
        "Climate control systems",
        "Hydroponics and aquaponics systems",
      ],
    },
    {
      label: "Expertise",
      searchTerm: "farm management",
      icon: <ChartBarIcon />,
      subcategories: [
        "Farm planning and scheduling",
        "Crop monitoring and analysis",
        "Livestock management",
        "Financial management",
      ],
    },
  ];

  const sortOptions = [
    { label: "Price: Low to High", value: "price_asc" },
    { label: "Price: High to Low", value: "price_desc" },
    { label: "Newest Arrivals", value: "newest" },
    { label: "Best Sellers", value: "best_sellers" },
    { label: "Customer Ratings", value: "customer_ratings" },
  ];

  const { products } = useApp();
  const [selectedCategory, setSelectedCategory] = useState(null);
  const categoryScrollRef = useRef(null);

  const scrollCategories = (direction) => {
    categoryScrollRef.current?.scrollBy({
      left: direction * 240,
      behavior: "smooth",
    });
  };

  return (
    <section class="flex flex-col gap-8 mt-4">
      {/* Banner */}
      <div className="relative w-full h-98 rounded-2xl overflow-hidden">
        <img
          src="/img/banner.jpeg"
          alt="Banner"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 flex flex-col items-center justify-center space-y-8 bg-linear-to-t from-black/80 to-transparent p-8 text-center">
          <h1 className="max-w-4xl text-4xl font-bold text-white md:text-5xl">
            Find the best products for your farm
          </h1>

          <div className="flex gap-2 w-full md:max-w-4xl rounded-2xl border border-white/15 bg-white/20 p-3 shadow-lg backdrop-blur-md">
            {/* <div className="flex gap-2 rounded-2xl bg-white p-2"> */}
            <input
              type="text"
              placeholder="Search for products or dealers..."
              className="min-w-0 flex-1 rounded-lg p-2 outline-none"
            />
            <button type="button" className="btn-primary py-2!">
              <span>Search</span>
            </button>
            {/* </div> */}

            {/* <div className="mt-4 flex flex-wrap gap-3">
              {quickActions.map((action) => (
                <a
                  key={action.label}
                  href={action.href}
                  className="flex-1 cursor-pointer rounded-full bg-white px-4 py-2 text-sm font-medium text-gray-800 transition-colors hover:bg-gray-100"
                >
                  {action.label}
                </a>
              ))}
            </div> */}
          </div>
          <div className="flex items-center py-1! my-1! tracking-tighter! text-white/80">
            <SealCheckIcon
              size={20}
              weight="fill"
              className="inline-block mr-1"
            />
            <span>All dealers are verified</span>
          </div>
        </div>
      </div>
      {/* Categories */}

      <div className="surface-container mx-4 md:mx-0 flex flex-col gap-4">
        <div class="flex items-center justify-between border-b border-gray-300 pb-4">
          <h3 class="">Categories</h3>
          <div class="max-w-xl">
            <Link
              to="/categories"
              className="flex items-center gap-2 px-4 py-2 btn-text"
            >
              <span>View all dealers</span>
              <ArrowRightIcon />
            </Link>
          </div>
        </div>
        <div className="relative flex items-center">
          <button
            type="button"
            aria-label="Scroll categories left"
            onClick={() => scrollCategories(-1)}
            className="absolute left-0 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-gray-200 bg-white/95 text-gray-700 shadow-sm backdrop-blur-xs hover:bg-gray-100"
          >
            <CaretLeftIcon size={16} weight="bold" />
          </button>

          <div
            ref={categoryScrollRef}
            className="flex w-full gap-2 overflow-x-auto px-9 scrollbar-none [&::-webkit-scrollbar]:hidden"
          >
            {categories.map((category) => {
              const isSelected = selectedCategory?.label === category.label;

              return (
                <button
                  key={category.label}
                  type="button"
                  onClick={() =>
                    setSelectedCategory((prev) =>
                      prev?.label === category.label ? null : category,
                    )
                  }
                  className={`btn-text shrink-0 justify-between! ${
                    isSelected
                      ? "bg-slate-300! hover:bg-slate-300! text-gray-900!"
                      : ""
                  }`}
                >
                  <div className="flex items-center space-x-2">
                    {category.icon}
                    <span>{category.label}</span>
                  </div>
                  {isSelected ? (
                    <CaretDownIcon
                      size={16}
                      weight="bold"
                      className="ml-1 text-gray-700"
                    />
                  ) : (
                    <CaretRightIcon
                      size={16}
                      weight="bold"
                      className="ml-1 text-gray-400"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            aria-label="Scroll categories right"
            onClick={() => scrollCategories(1)}
            className="absolute right-0 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-gray-200 bg-white/95 text-gray-700 shadow-sm backdrop-blur-xs hover:bg-gray-100"
          >
            <CaretRightIcon size={16} weight="bold" />
          </button>
        </div>

        {selectedCategory && (
          <div className="flex flex-wrap content-start items-start gap-2 border-t border-gray-300 pt-4">
            <div
              onClick={() => setSelectedCategory(null)}
              className="cursor-pointer rounded-full bg-slate-100 px-4 py-2 text-sm font-medium text-gray-800 transition-colors hover:border-gray-300 hover:bg-slate-300"
            >
              <XIcon size={16} weight="bold" className="inline-block mr-1" />
              <span>Clear</span>
            </div>
            {selectedCategory.subcategories.map((subcategory) => (
              <div
                key={subcategory}
                className="cursor-pointer rounded-full bg-slate-100 px-4 py-2 text-sm font-medium text-gray-800 transition-colors hover:border-gray-300 hover:bg-slate-300"
              >
                {subcategory}
              </div>
            ))}
          </div>
        )}
      </div>
      {/* Featured Products */}
      <div class="surface-container mx-4 md:mx-0 flex flex-col gap-4">
        <div class="flex items-center justify-between border-b border-gray-300 pb-4">
          <h3 class="">All Products</h3>
          <button type="button" class="btn-text">
            <SlidersHorizontalIcon size={20} weight="bold" />
            <span>Filter</span>
          </button>
        </div>
        <Lister type="products" items={products} />
      </div>
    </section>
  );
}

export default HomePage;
