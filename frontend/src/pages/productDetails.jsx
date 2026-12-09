import { useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import {
  MapPinIcon,
  PackageIcon,
  SealCheckIcon,
  ShoppingCartIcon,
  StorefrontIcon,
} from "@phosphor-icons/react";
import DropDown from "../components/dropdown";
import Lister from "../components/lister";
import { useApp } from "../contexts/appContext";

function ProductDetails() {
  const { id } = useParams();
  const {
    isInitializing,
    getProductById,
    getListingsForProduct,
    getSimilarListings,
    addToCart,
  } = useApp();

  const [compareBy, setCompareBy] = useState("price");
  const [selectedListingId] = useState(null);

  const product = useMemo(() => getProductById(id), [getProductById, id]);
  const productListings = useMemo(
    () => getListingsForProduct(id),
    [getListingsForProduct, id],
  );

  const activeListing = useMemo(() => {
    if (productListings.length === 0) return null;
    return (
      productListings.find((l) => l.id === selectedListingId) ||
      productListings[0]
    );
  }, [productListings, selectedListingId]);

  const similarItems = useMemo(
    () => getSimilarListings(id, compareBy),
    [getSimilarListings, id, compareBy],
  );

  const compareOptions = [
    { label: "Price", value: "price" },
    { label: "Dealer", value: "dealer" },
    { label: "Location", value: "location" },
    { label: "Stock Availability", value: "stock" },
  ];

  if (isInitializing && !product) {
    return (
      <section className="m-4 flex flex-col gap-4">
        <div className="surface-container p-6 text-gray-500">
          Loading product details...
        </div>
      </section>
    );
  }

  if (!product) {
    return (
      <section className="m-4 flex flex-col gap-4">
        <div className="surface-container p-6 text-gray-600">
          Product not found.
        </div>
      </section>
    );
  }

  const displayImage = activeListing?.product?.image || product.image;
  const displayPrice = activeListing?.price || product.min_price;
  const dealer = activeListing?.dealer;

  return (
    <section className="m-4 flex flex-col gap-8">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {displayImage ? (
          <img
            src={displayImage}
            alt={product.name}
            className="w-full h-100 rounded-2xl object-cover"
          />
        ) : (
          <div className="flex h-100 w-full items-center justify-center rounded-2xl bg-gray-100 text-gray-400">
            <PackageIcon size={48} />
          </div>
        )}

        <div className="surface-container h-100 flex flex-col justify-between gap-4 p-2">
          <div className="flex flex-col flex-1 gap-2">
            <div className="flex items-center justify-between gap-2">
              <h1 className="font-sans! text-2xl font-bold text-gray-900">
                {product.name}
              </h1>
              <span className="rounded-full font-medium text-gray-700 uppercase">
                {product.category_name}
              </span>
            </div>

            <p className="text-gray-600 flex-1 line-clamp-3">
              {activeListing?.description ||
                product.description ||
                `Standard ${product.unit} agricultural supply.`}
            </p>

            <div className="flex items-baseline gap-2">
              <p className="text-2xl font-bold text-green-600">
                {displayPrice ? `UGX ${displayPrice}` : product.unit}
              </p>
              {displayPrice && (
                <span className="text-xs text-gray-500">/ {product.unit}</span>
              )}
            </div>

            <hr className="my-2 border-gray-300" />

            {/* <label className="font-semibold uppercase text-gray-600">
              Dealer info
            </label> */}

            {dealer ? (
              <div className="flex flex-col gap-2 rounded-lg p-4! bg-slate-100">
                <div className="flex items-center gap-2">
                  {dealer.profile_picture ? (
                    <img
                      src={dealer.profile_picture}
                      alt={dealer.business_name}
                      className="h-10 w-10 rounded-lg object-cover"
                    />
                  ) : (
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-50 text-green-700">
                      <StorefrontIcon size={18} />
                    </div>
                  )}
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2 font-serif text-base font-semibold normal-case text-gray-900">
                      <h5>{dealer.business_name}</h5>
                      {dealer.is_verified && (
                        <SealCheckIcon
                          size={16}
                          weight="fill"
                          className="text-green-600"
                        />
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-gray-500">
                      <MapPinIcon size={14} />
                      <span>
                        {activeListing.location || dealer.location}
                        {dealer.district ? `, ${dealer.district}` : ""}
                      </span>
                    </div>
                  </div>
                </div>

                <span className="text-xs text-gray-500">
                  {activeListing.in_stock
                    ? `${activeListing.stock} available`
                    : "Out of stock"}
                </span>
              </div>
            ) : (
              <p className="text-sm text-gray-500">
                No active dealer offers for this product yet.
              </p>
            )}
          </div>

          {activeListing && (
            <button
              type="button"
              disabled={!activeListing.in_stock}
              onClick={() => addToCart(activeListing)}
              className="btn-primary w-full justify-center disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ShoppingCartIcon size={18} weight="bold" />
              <span>Add to Cart</span>
            </button>
          )}
        </div>
      </div>

      <div className="surface-container flex flex-col gap-4 p-4">
        <div className="flex items-center justify-between gap-4">
          <h3>Compare by</h3>
          <div className="max-w-xl">
            <DropDown
              placeholder="Compare by"
              options={compareOptions}
              value={compareBy}
              onChange={(val) =>
                setCompareBy(typeof val === "object" ? val.value : val)
              }
            />
          </div>
        </div>
        <Lister type="products" items={similarItems} />
      </div>
    </section>
  );
}

export default ProductDetails;
