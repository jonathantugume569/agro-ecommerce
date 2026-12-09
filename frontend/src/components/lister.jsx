import {
  MapPinIcon,
  PackageIcon,
  SealCheckIcon,
  StorefrontIcon,
} from "@phosphor-icons/react";
import { useNavigate } from "react-router-dom";

function Lister({ type, items }) {
  const navigate = useNavigate();

  if (!items || items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-gray-200 bg-gray-100/80 p-2 text-gray-500">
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
          const product = item.product || item;
          const rawPrice = item.price ?? product.min_price;
          const displayPrice = rawPrice ? String(rawPrice).split(".")[0] : null;
          const description = item.description || product.description;

          return (
            <article
              key={item.id}
              onClick={() => navigate(`/products/${product.id}`)}
              className="flex cursor-pointer flex-col justify-between rounded-3xl border border-gray-200 bg-white p-4 transition-transform duration-200 hover:scale-102"
            >
              <div>
                <div className="relative mb-3 aspect-16/10 w-full overflow-hidden rounded-xl bg-gray-100">
                  {product.image ? (
                    <img
                      src={product.image}
                      alt={product.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-gray-400">
                      <PackageIcon size={32} />
                    </div>
                  )}
                  <span className="absolute top-2 left-2 rounded-full bg-white/95 px-2.5 py-0.5 text-xs font-medium text-gray-700">
                    {product.category_name}
                  </span>
                </div>

                <div className="text-xl font-bold text-green-600">
                  {displayPrice
                    ? `UGX - ${displayPrice} @ ${product.unit}`
                    : product.unit}
                </div>

                <h6 className="mt-1 line-clamp-1 font-sans! font-semibold text-gray-900">
                  {product.name}
                </h6>

                {item.dealer && (
                  <div className="mt-1 flex items-center gap-1.5 font-serif text-sm normal-case text-gray-700">
                    <span className="truncate">
                      {item.dealer.business_name}
                    </span>
                    {item.dealer.is_verified && (
                      <SealCheckIcon
                        size={14}
                        weight="fill"
                        className="shrink-0 text-green-600"
                      />
                    )}
                  </div>
                )}

                {(item.location || item.dealer?.district) && (
                  <div className="mt-1 flex items-center gap-1 text-xs text-gray-500">
                    <MapPinIcon size={13} className="shrink-0" />
                    <span className="truncate">
                      {item.location || item.dealer.district}
                    </span>
                  </div>
                )}

                {description && (
                  <p className="mt-1 line-clamp-2 text-xs text-gray-500">
                    {description}
                  </p>
                )}
              </div>

              {typeof item.in_stock === "boolean" ? (
                <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3 text-xs">
                  <span
                    className={
                      item.in_stock
                        ? "font-medium text-gray-700"
                        : "text-red-500"
                    }
                  >
                    {item.in_stock ? `${item.stock} in stock` : "Out of stock"}
                  </span>
                  {item.dealer?.district && (
                    <span className="text-gray-400">
                      {item.dealer.district}
                    </span>
                  )}
                </div>
              ) : (
                typeof product.listing_count === "number" && (
                  <div className="mt-4 border-t border-gray-100 pt-3 text-xs text-gray-500">
                    {product.listing_count} listings
                  </div>
                )
              )}
            </article>
          );
        }

        if (type === "dealers") {
          return (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-2 transition-shadow hover:shadow-md"
            >
              <div>
                <div className="flex items-center gap-3">
                  {item.profile_picture ? (
                    <img
                      src={item.profile_picture}
                      alt={item.business_name}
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
                        {item.business_name}
                      </h6>
                      {item.is_verified && (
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
                        {item.location}
                        {item.district ? `, ${item.district}` : ""}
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
                    item.is_verified
                      ? "font-medium text-green-700"
                      : "text-gray-400"
                  }
                >
                  {item.is_verified ? "Verified dealer" : "Unverified"}
                </span>
                <span className="text-gray-500">{item.district}</span>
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