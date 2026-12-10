import {
  MapPinIcon,
  PackageIcon,
  SealCheckIcon,
  StorefrontIcon,
} from "@phosphor-icons/react";
import Skeleton from "react-loading-skeleton";
import { useNavigate } from "react-router-dom";

function Lister({ type, items, isLoading = false, skeletonCount = 8 }) {
  const navigate = useNavigate();

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: skeletonCount }).map((_, idx) =>
          type === "dealers" ? (
            <div
              key={idx}
              className="flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-4"
            >
              <div className="flex items-center gap-3">
                <Skeleton width={48} height={48} borderRadius={12} />
                <div className="flex-1">
                  <Skeleton width="75%" height={16} />
                  <Skeleton width="50%" height={12} className="mt-1" />
                </div>
              </div>
              <div className="mt-3">
                <Skeleton count={2} height={11} />
              </div>
              <div className="mt-4 flex justify-between border-t border-gray-100 pt-3">
                <Skeleton width={80} height={12} />
                <Skeleton width={64} height={12} />
              </div>
            </div>
          ) : (
            <div
              key={idx}
              className="flex flex-col justify-between rounded-3xl border border-gray-200 bg-white p-4"
            >
              <div>
                <div className="mb-3 aspect-16/10 w-full overflow-hidden rounded-xl">
                  <Skeleton height="100%" />
                </div>
                <Skeleton width="65%" height={22} />
                <Skeleton width="85%" height={16} className="mt-1.5" />
                <Skeleton width="55%" height={14} className="mt-1.5" />
                <Skeleton width="40%" height={12} className="mt-1" />
              </div>
              <div className="mt-4 flex justify-between border-t border-gray-100 pt-3">
                <Skeleton width={64} height={12} />
                <Skeleton width={80} height={12} />
              </div>
            </div>
          ),
        )}
      </div>
    );
  }

  if (!items || items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-gray-200 bg-gray-100/80 p-6 text-gray-500">
        <span className="text-lg font-medium">No {type} found.</span>
        <span className="text-sm">
          Try adjusting your search or filter options.
        </span>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
      {items.map((item) => {
        if (type === "products") {
          const displayPrice = item.price
            ? Number(item.price).toLocaleString()
            : null;
          const inStock = item.is_available && item.stock_quantity > 0;

          return (
            <article
              key={item.id}
              onClick={() => navigate(`/products/${item.id}`)}
              className="flex cursor-pointer flex-col justify-between rounded-3xl border border-gray-200 bg-white p-4 transition-transform duration-200 hover:scale-102"
            >
              <div>
                <div className="relative mb-3 aspect-16/10 w-full overflow-hidden rounded-xl bg-gray-100">
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-gray-400">
                      <PackageIcon size={32} />
                    </div>
                  )}
                  <span className="absolute top-2 left-2 rounded-full bg-white/95 px-2.5 py-0.5 text-xs font-medium text-gray-700">
                    {item.category_name}
                  </span>
                </div>

                <div className="text-xl font-bold text-green-600">
                  {displayPrice
                    ? `UGX ${displayPrice} / ${item.unit}`
                    : item.unit}
                </div>

                <h6 className="mt-1 line-clamp-1 font-sans! font-semibold text-gray-900">
                  {item.name}
                </h6>

                {item.dealership_name && (
                  <div className="mt-1 flex items-center gap-1.5 text-sm normal-case text-gray-700">
                    <span className="truncate">{item.dealership_name}</span>
                    <SealCheckIcon
                      size={14}
                      weight="fill"
                      className="shrink-0 text-green-600"
                    />
                  </div>
                )}

                {item.dealership_location_label && (
                  <div className="mt-1 flex items-center gap-1 text-xs text-gray-500">
                    <MapPinIcon size={13} className="shrink-0" />
                    <span className="truncate">
                      {item.dealership_location_label}
                    </span>
                  </div>
                )}

                {item.description && (
                  <p className="mt-1 line-clamp-2 text-xs text-gray-500">
                    {item.description}
                  </p>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3 text-xs">
                <span
                  className={
                    inStock ? "font-medium text-gray-700" : "text-red-500"
                  }
                >
                  {inStock ? `${item.stock_quantity} in stock` : "Out of stock"}
                </span>
                {item.dealership_location_label && (
                  <span className="truncate max-w-28 text-gray-400">
                    {item.dealership_location_label}
                  </span>
                )}
              </div>
            </article>
          );
        }

        if (type === "dealers") {
          const isVerified =
            item.is_active || item.verification_status === "APPROVED";

          return (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-4 transition-shadow hover:shadow-md"
            >
              <div>
                <div className="flex items-center gap-3">
                  {item.logo ? (
                    <img
                      src={item.logo}
                      alt={item.name}
                      className="h-12 w-12 shrink-0 rounded-xl object-cover"
                    />
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-green-50 text-green-700">
                      <StorefrontIcon size={22} />
                    </div>
                  )}

                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <h6 className="truncate font-semibold text-gray-900">
                        {item.name}
                      </h6>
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
                        {item.location_label || "Uganda"}
                      </span>
                    </div>
                  </div>
                </div>

                {item.description && (
                  <p className="mt-3 line-clamp-2 text-xs text-gray-500">
                    {item.description}
                  </p>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3 text-xs">
                <span
                  className={
                    isVerified ? "font-medium text-green-700" : "text-gray-400"
                  }
                >
                  {isVerified ? "Verified dealer" : "Pending verification"}
                </span>
                <span className="truncate max-w-28 text-gray-500">
                  {item.location_label}
                </span>
              </div>
            </article>
          );
        }

        return null;
      })}
    </div>
  );
}

export default Lister;
