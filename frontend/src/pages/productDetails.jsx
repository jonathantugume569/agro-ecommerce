import { useCallback, useEffect, useMemo, useState } from "react";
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
import {
  createProductReview,
  fetchProductById,
  fetchProductReviews,
} from "../services/requests";
import { Link } from "react-router-dom";

function ProductDetails() {
  const { id } = useParams();
  const {
    isInitializing,
    getProductById,
    getSimilarProducts,
    addToCart,
    user,
    orders,
    notify,
  } = useApp();

  const [compareBy, setCompareBy] = useState("price");
  const [fetchedProduct, setFetchedProduct] = useState(null);
  const [isLoadingProduct, setIsLoadingProduct] = useState(false);
  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewError, setReviewError] = useState("");
  const [rating, setRating] = useState("5");
  const [reviewComment, setReviewComment] = useState("");
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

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

  const refreshReviews = useCallback(async () => {
    setReviewsLoading(true);
    setReviewError("");
    try {
      const result = await fetchProductReviews(id);
      setReviews(Array.isArray(result) ? result : result?.results || []);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not load reviews.";
      setReviewError(message);
      notify.error("Reviews could not be loaded", message);
    } finally {
      setReviewsLoading(false);
    }
  }, [id, notify]);

  useEffect(() => {
    if (id) refreshReviews();
  }, [id, refreshReviews]);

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
  const reviewableItem =
    user?.role === "FARMER"
      ? orders
          .flatMap((order) => order.items || [])
          .find(
            (item) =>
              item.product === product.id &&
              item.status === "FULFILLED" &&
              item.delivery?.status === "DELIVERED",
          )
      : null;
  const myReview = reviews.find((review) => review.reviewer === user?.id);

  const submitReview = async (event) => {
    event.preventDefault();
    if (!reviewableItem || myReview) return;
    setIsSubmittingReview(true);
    try {
      await notify.promise(
        createProductReview({
          order_item: reviewableItem.id,
          rating: Number(rating),
          comment: reviewComment.trim(),
        }),
        {
          loading: "Submitting review…",
          success: "Thanks for reviewing this product.",
          error: (error) =>
            error instanceof Error
              ? error.message
              : "Review could not be submitted.",
        },
      );
      setReviewComment("");
      await refreshReviews();
    } catch {
      // The request toast reports validation and network errors.
    } finally {
      setIsSubmittingReview(false);
    }
  };

  return (
    <section className="m-4 flex flex-col gap-8">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:items-stretch">
        {/* Left: Image stretches to match the details card on desktop */}
        <div className="relative aspect-4/3 w-full overflow-hidden rounded-2xl bg-gray-100 md:aspect-auto md:min-h-100">
          {product.image ? (
            <img
              src={product.image}
              alt={product.name}
              className="h-full w-full object-cover md:absolute md:inset-0"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-gray-400 md:absolute md:inset-0">
              <PackageIcon size={48} />
            </div>
          )}
        </div>

        {/* Right: Natural height drives the row; never overflows */}
        <div className="surface-container flex min-w-0 flex-col justify-between gap-4 p-4">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h1 className="min-w-0 flex-1 font-sans! text-2xl font-bold text-gray-900">
                {product.name}
              </h1>
              {product.category_name && (
                <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-gray-700 uppercase">
                  {product.category_name}
                </span>
              )}
            </div>

            <p className="line-clamp-3 text-gray-600">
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

            <hr className="border-gray-300" />

            <Link
              to={`/dealers/${product.dealership}`}
              className="flex flex-col gap-2 rounded-lg bg-slate-100 p-4! transition-colors hover:bg-slate-200"
            >
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-green-50 text-green-700">
                  <StorefrontIcon size={18} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-base font-semibold text-gray-900">
                    <span className="truncate">{product.dealership_name}</span>
                    <SealCheckIcon
                      size={16}
                      weight="fill"
                      className="shrink-0 text-green-600"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-gray-500">
                    <MapPinIcon size={14} className="shrink-0" />
                    <span className="truncate">
                      {product.dealership_location_label || "Uganda"}
                    </span>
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

      <section className="surface-container flex flex-col gap-4 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-300 pb-3">
          <div>
            <h3>Customer reviews</h3>
            <p className="text-sm text-gray-600">
              {reviews.length
                ? `${reviews.length} review${reviews.length === 1 ? "" : "s"} · ${(
                    reviews.reduce((sum, review) => sum + review.rating, 0) /
                    reviews.length
                  ).toFixed(1)} average`
                : "No reviews yet"}
            </p>
          </div>
        </div>

        {user?.role === "FARMER" &&
          (myReview ? (
            <p className="surface-card p-3 text-sm text-slate-600">
              You reviewed this product after delivery.
            </p>
          ) : reviewableItem ? (
            <form
              onSubmit={submitReview}
              className="surface-card flex flex-col gap-3 p-4"
            >
              <h4>How was your order?</h4>
              <label className="flex flex-col gap-1 text-sm font-medium">
                Rating
                <select
                  value={rating}
                  onChange={(event) => setRating(event.target.value)}
                >
                  {[5, 4, 3, 2, 1].map((value) => (
                    <option key={value} value={value}>
                      {value} / 5
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1 text-sm font-medium">
                Review{" "}
                <span className="font-normal text-slate-500">(optional)</span>
                <textarea
                  rows={3}
                  value={reviewComment}
                  onChange={(event) => setReviewComment(event.target.value)}
                />
              </label>
              <button
                type="submit"
                className="btn-primary self-start"
                disabled={isSubmittingReview}
              >
                {isSubmittingReview ? "Submitting…" : "Submit review"}
              </button>
            </form>
          ) : (
            <p className="text-sm text-slate-600">
              Reviews unlock after this product has been delivered from one of
              your orders.
            </p>
          ))}

        {reviewError && (
          <p role="alert" className="text-sm text-rose-700">
            {reviewError}
          </p>
        )}
        {reviewsLoading ? (
          <p className="text-sm text-slate-500">Loading reviews…</p>
        ) : reviews.length > 0 ? (
          <div className="flex flex-col divide-y divide-slate-200">
            {reviews.map((review) => (
              <article key={review.id} className="flex flex-col gap-1 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-slate-900">
                    {review.reviewer_username}
                  </p>
                  <span className="text-sm font-semibold text-slate-700">
                    ★ {review.rating}/5
                  </span>
                </div>
                {review.comment && (
                  <p className="text-sm text-slate-600">{review.comment}</p>
                )}
                <time className="text-xs text-slate-500">
                  {new Date(review.created_at).toLocaleDateString()}
                </time>
              </article>
            ))}
          </div>
        ) : null}
      </section>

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
