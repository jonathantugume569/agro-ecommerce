export const STATUS_PILL = {
  pending: "pill-pending",
  accepted: "pill-approved",
  rejected: "pill-rejected",
  cancelled: "pill-rejected",
};

export function listingToCartItem(listing) {
  const product = listing.product || {};
  return {
    listingId: listing.id,
    name: product.unit ? `${product.name} (${product.unit})` : product.name,
    dealerName: listing.dealer?.business_name ?? "Dealer",
    price: Number(listing.price),
    stock: listing.stock,
  };
}
