import { useEffect, useMemo, useState } from "react";
import Skeleton from "react-loading-skeleton";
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
import { fetchProductById } from "../services/requests";
import { Link } from "react-router-dom";

function ProductDetails() {
  const { id } = useParams();
  const { isInitializing, getProductById, getSimilarProducts, addToCart } =
    useApp();

  const [compareBy, setCompareBy] = useState("price");
  const [fetchedProduct, setFetchedProduct] = useState(null);
  const [isLoadingProduct, setIsLoadingProduct] = useState(false);

  const cachedProduct = useMemo(() => getProductById(id), [getProductById, id]);
  const product = cachedProduct || fetchedProduct;

  useEffect(() => {
    if (cachedProduct || !id) return;
    let active = true;
    setIsLoadingProduct(true);
    fetchProductById(id)
      .then((data) => {
        if (active) setFetchedProduct(data);
      })
      .catch(() => {
        if (active) setFetchedProduct(null);
      })
      .finally(() => {
        if (active) setIsLoadingProduct(false);
      });
    return () => {
      active = false;
    };
  }, [cachedProduct, id]);

  const similarItems = useMemo(
    () => getSimilarProducts(id, compareBy),
    [getSimilarProducts, id, compareBy],
  );

  const compareOptions = [
    { label: "Price", value: "price" },
    { label: "Dealership", value: "dealership" },
    { label: "Location", value: "location" },
    { label: "Stock Availability", value: "stock" },
  ];

  if ((isInitializing || isLoadingProduct) && !product) {
    return (
      <section className="m-4 flex flex-col gap-8">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="h-100 w-full overflow-hidden rounded-2xl">
            <Skeleton height="100%" />
          </div>
          <div className="surface-container flex h-100 flex-col justify-between gap-4 p-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <Skeleton width={240} height={28} />
                <Skeleton width={90} height={22} borderRadius={999} />
              </div>
              <Skeleton count={2} height={14} />
              <Skeleton width={160} height={30} />
              <Skeleton height={88} borderRadius={12} />
            </div>
            <Skeleton height={44} borderRadius={12} />
          </div>
        </div>

        <div className="surface-container flex flex-col gap-4 p-4">
          <div className="flex items-center justify-between gap-4">
            <Skeleton width={140} height={24} />
            <Skeleton width={180} height={38} borderRadius={10} />
          </div>
          <Lister type="products" items={[]} isLoading skeletonCount={4} />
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

  const displayPrice = product.price
    ? Number(product.price).toLocaleString()
    : null;
  const inStock = product.is_available && product.stock_quantity > 0;

  return (
    <section className="m-4 flex flex-col gap-8">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {product.image ? (
          <img
            src={product.image}
            alt={product.name}
            className="w-full h-100 rounded-2xl object-cover"
          />
        ) : (
          <div className="flex h-100 w-full items-center justify-center rounded-2xl bg-gray-100 text-gray-400">
            <PackageIcon size={48} />
          </div>
        )}

        <div className="surface-container h-100 flex flex-col justify-between gap-4 p-4">
          <div className="flex flex-col flex-1 gap-2">
            <div className="flex-col md:flex gap-4 items-center justify-between">
              <h1 className="font-sans! text-2xl font-bold text-gray-900">
                {product.name}
              </h1>
              <span className="rounded-full font-medium text-gray-700 uppercase">
                {product.category_name}
              </span>
            </div>

            <p className="text-gray-600 flex-1 line-clamp-3">
              {product.description ||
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

            <Link
              to={`/dealers/${product.dealership}`}
              className="flex flex-col gap-2 rounded-lg bg-slate-100 p-4! transition-colors hover:bg-slate-200"
            >
              <div className="flex items-center gap-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-50 text-green-700">
                  <StorefrontIcon size={18} />
                </div>
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-1.5 text-base font-semibold text-gray-900">
                    <span>{product.dealership_name}</span>
                    <SealCheckIcon
                      size={16}
                      weight="fill"
                      className="text-green-600"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-gray-500">
                    <MapPinIcon size={14} />
                    <span>{product.dealership_location_label || "Uganda"}</span>
                  </div>
                </div>
              </div>

              <span className="text-xs text-gray-500">
                {inStock
                  ? `${product.stock_quantity} available`
                  : "Out of stock"}
              </span>
            </Link>
          </div>

          <button
            type="button"
            disabled={!inStock}
            onClick={() => addToCart(product)}
            className="btn-primary w-full justify-center disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ShoppingCartIcon size={18} weight="bold" />
            <span>Add to Cart</span>
          </button>
        </div>
      </div>

      <div className="surface-container flex flex-col gap-4 p-4">
        <div className="flex items-center justify-between gap-4">
          <h3>Compare by</h3>
          <div className="w-3xs!">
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
        <Lister
          type="products"
          items={similarItems}
          isLoading={isInitializing}
          skeletonCount={4}
        />
      </div>
    </section>
  );
}

export default ProductDetails;
