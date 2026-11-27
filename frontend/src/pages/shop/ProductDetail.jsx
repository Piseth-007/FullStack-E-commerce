import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  ImageOff,
  Leaf,
  Minus,
  Plus,
  ShoppingBag,
  Star,
  Truck,
  ShieldCheck,
  Sparkles,
  RefreshCw,
} from "lucide-react";

import api from "../../api/axios";
import { useCart } from "../../context/useCard";
import { useToast } from "../../context/useToast";
import { useAuth } from "../../context/useAuth";
import { useFavorites } from "../../context/useFavorites";
import { useLanguage } from "../../context/useLanguage";
import FavoriteButton from "../../components/storefront/FavoriteButton";
import { fetchWithCache, getCached } from "../../utils/apiCache";
import NotFound from "./NotFound";

export default function ProductDetail() {
  const { slug, id } = useParams();
  const identifier = slug || id;
  const navigate = useNavigate();

  const { user } = useAuth();
  const { addToCart } = useCart();
  const { showToast } = useToast();
  const { isFavorited, toggleFavorite } = useFavorites();
  const { t, isKhmer } = useLanguage();

  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [relatedProducts, setRelatedProducts] = useState([]);

  const [activeImage, setActiveImage] = useState(0);
  const [quantity, setQuantity] = useState(1);

  const [loading, setLoading] = useState(true);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [relatedLoading, setRelatedLoading] = useState(true);
  const [error, setError] = useState(false);

  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [showCartSheet, setShowCartSheet] = useState(false);

  const [favPending, setFavPending] = useState(false);
  const favorited = isFavorited(product?.id);

  const handleToggleFavorite = async () => {
    if (!user) {
      showToast?.(t("auth_required_favorites", "Please sign in to save favorites"), "info");
      navigate("/login");
      return;
    }

    if (!product?.id || favPending) return;

    const wasFavorited = favorited;
    setFavPending(true);
    try {
      await toggleFavorite(product.id);
      showToast?.(
        wasFavorited
          ? t("favorite_removed", "Removed from favorites")
          : t("favorite_added", "Added to favorites"),
        "success"
      );
    } catch {
      showToast?.(t("favorite_update_err", "Couldn't update favorites"), "error");
    } finally {
      setFavPending(false);
    }
  };

  useEffect(() => {
    let mounted = true;

    const loadProduct = async () => {
      // Instant render from cache if available (e.g. from hover prefetch)
      const cached = getCached(`/products/${identifier}`);
      if (cached && !cached.isStale) {
        const data = cached.data?.data || cached.data;
        setProduct(data);
        setLoading(false);
      } else {
        setLoading(true);
      }

      setError(false);
      setActiveImage(0);
      setQuantity(1);
      setAdded(false);
      setShowCartSheet(false);

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });

      try {
        const resData = await fetchWithCache(`/products/${identifier}`);

        if (mounted) {
          const data = resData.data || resData;
          setProduct(data);

          // If the user accessed via numeric id and product has a slug, update the URL cleanly
          if (data?.slug && identifier !== data.slug && !isNaN(Number(identifier))) {
            navigate(`/products/${data.slug}`, { replace: true });
          }
        }
      } catch {
        if (mounted) {
          setError(true);
          setProduct(null);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    loadProduct();

    return () => {
      mounted = false;
    };
  }, [identifier, navigate]);

  useEffect(() => {
    let mounted = true;

    const loadReviews = async () => {
      setReviewsLoading(true);

      try {
        const response = await api.get(`/products/${identifier}/reviews`);

        if (mounted) {
          const data = response.data?.data || response.data || [];
          setReviews(Array.isArray(data) ? data : []);
        }
      } catch {
        if (mounted) {
          setReviews([]);
        }
      } finally {
        if (mounted) {
          setReviewsLoading(false);
        }
      }
    };

    loadReviews();

    return () => {
      mounted = false;
    };
  }, [identifier]);

  useEffect(() => {
    let mounted = true;

    const loadRelatedProducts = async () => {
      if (!product?.id) {
        setRelatedProducts([]);
        setRelatedLoading(false);
        return;
      }

      const categoryId = product.category_id ?? product.category?.id ?? null;

      if (categoryId === null || categoryId === undefined) {
        setRelatedProducts([]);
        setRelatedLoading(false);
        return;
      }

      setRelatedLoading(true);

      try {
        const response = await fetchWithCache("/products", {
          category_id: categoryId,
        });

        const data = response?.data || response || [];
        const products = Array.isArray(data)
          ? data
          : Array.isArray(data?.data)
            ? data.data
            : [];

        const currentProductId = String(product.id);
        const currentCategoryId = String(categoryId);

        const matchingProducts = products.filter((item) => {
          const itemCategoryId = item.category_id ?? item.category?.id ?? null;

          if (itemCategoryId === null || itemCategoryId === undefined) {
            return false;
          }

          return (
            String(itemCategoryId) === currentCategoryId &&
            String(item.id) !== currentProductId
          );
        });

        const shuffled = [...matchingProducts];

        for (let index = shuffled.length - 1; index > 0; index -= 1) {
          const randomIndex = Math.floor(Math.random() * (index + 1));

          [shuffled[index], shuffled[randomIndex]] = [
            shuffled[randomIndex],
            shuffled[index],
          ];
        }

        if (mounted) {
          setRelatedProducts(shuffled.slice(0, 4));
        }
      } catch {
        if (mounted) {
          setRelatedProducts([]);
        }
      } finally {
        if (mounted) {
          setRelatedLoading(false);
        }
      }
    };

    loadRelatedProducts();

    return () => {
      mounted = false;
    };
  }, [product]);

  const images = Array.isArray(product?.images) ? product.images : [];

  const skinTypes = Array.isArray(product?.skin_types)
    ? product.skin_types
    : [];

  const price = Number(product?.price || 0);
  const discount = Number(product?.discount || 0);
  const stock = Number(product?.stock || 0);

  const rating = Number(product?.reviews_avg_rating || 0);
  const reviewCount = Number(product?.reviews_count || 0);

  const hasDiscount = discount > 0;
  const isOutOfStock = stock <= 0;
  const isLowStock = stock > 0 && stock <= 5;

  const finalPrice = useMemo(() => {
    if (!hasDiscount) {
      return price;
    }

    return price - (price * discount) / 100;
  }, [price, discount, hasDiscount]);

  const totalPrice = finalPrice * quantity;

  const formatPrice = (value) =>
    new Intl.NumberFormat("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);

  const getImageUrl = (image) => {
    if (!image) {
      return null;
    }

    if (typeof image === "string") {
      return image;
    }

    return image.url || image.image_url || image.path || null;
  };

  const nextImage = () => {
    if (images.length <= 1) {
      return;
    }

    setActiveImage((current) =>
      current === images.length - 1 ? 0 : current + 1,
    );
  };

  const previousImage = () => {
    if (images.length <= 1) {
      return;
    }

    setActiveImage((current) =>
      current === 0 ? images.length - 1 : current - 1,
    );
  };

  const decreaseQuantity = () => {
    setQuantity((current) => Math.max(1, current - 1));
  };

  const increaseQuantity = () => {
    setQuantity((current) => Math.min(stock, current + 1));
  };

  const handleAddToCart = async () => {
    if (!user) {
      showToast(t("cart_auth_required", "Please sign in to add items to your cart"), "error");
      return;
    }

    if (!product || isOutOfStock || adding) {
      return;
    }

    setAdding(true);

    try {
      await addToCart(product.id, quantity);

      setAdded(true);
      setShowCartSheet(true);

      showToast(
        t("cart_added_qty_toast", "Added {qty} × {name} to cart", {
          qty: quantity,
          name: product.name,
        }),
      );

      setTimeout(() => {
        setAdded(false);
      }, 1800);
    } catch (err) {
      showToast(
        err.response?.data?.message || t("cart_add_err", "Failed to add to cart"),
        "error",
      );
    } finally {
      setAdding(false);
    }
  };

  if (loading) {
    return <ProductDetailSkeleton />;
  }

  if (error || !product) {
    return <NotFound type="product" />;
  }

  const categoryId = product.category_id ?? product.category?.id ?? null;

  return (
    <div className="overflow-hidden bg-paper text-ink">
      <style>{`
        @keyframes product-detail-fade {
          from {
            opacity: 0;
            transform: translateY(14px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes product-detail-image {
          from {
            opacity: 0;
            transform: scale(1.025);
          }

          to {
            opacity: 1;
            transform: scale(1);
          }
        }

        @keyframes product-detail-pulse {
          0%, 100% {
            transform: scale(1);
            opacity: .5;
          }

          50% {
            transform: scale(1.08);
            opacity: .8;
          }
        }

        @keyframes cart-sheet-backdrop {
          from {
            opacity: 0;
          }

          to {
            opacity: 1;
          }
        }

        @keyframes cart-sheet-rise {
          from {
            opacity: 0;
            transform: translateY(100%);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes cart-sheet-content {
          from {
            opacity: 0;
            transform: translateY(10px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .product-detail-fade {
          animation: product-detail-fade .7s ease-out both;
        }

        .product-detail-image {
          animation: product-detail-image .6s ease-out both;
        }

        .product-detail-pulse {
          animation: product-detail-pulse 4s ease-in-out infinite;
        }

        .cart-sheet-backdrop {
          animation: cart-sheet-backdrop .22s ease-out both;
        }

        .cart-sheet-panel {
          animation: cart-sheet-rise .46s cubic-bezier(.22, 1, .36, 1) both;
          will-change: transform;
        }

        .cart-sheet-content {
          animation: cart-sheet-content .35s .14s cubic-bezier(.22, 1, .36, 1) both;
        }

        @media (prefers-reduced-motion: reduce) {
          .product-detail-fade,
          .product-detail-image,
          .product-detail-pulse,
          .cart-sheet-backdrop,
          .cart-sheet-panel,
          .cart-sheet-content {
            animation: none !important;
          }
        }
      `}</style>

      <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-5 sm:pt-7">
        <div className="flex items-center gap-2 text-[11px] text-stone">
          <Link to="/products" className="transition-colors hover:text-moss">
            {t("shop_title", "Shop")}
          </Link>

          <span className="text-hairline">/</span>

          {product.category?.name && categoryId && (
            <>
              <Link
                to={`/products?category_id=${categoryId}`}
                className="capitalize transition-colors hover:text-moss"
              >
                {product.category.name}
              </Link>

              <span className="text-hairline">/</span>
            </>
          )}

          <span className="max-w-45 truncate text-ink">
            {product.name}
          </span>
        </div>
      </div>

      <main className="mx-auto max-w-6xl px-4 sm:px-6 pb-16 sm:pb-20 pt-5 sm:pt-7">
        <div className="grid items-start gap-8 sm:gap-10 p-4 sm:p-6 lg:p-10 lg:grid-cols-[1.05fr_.95fr] lg:gap-14">
          <div className="product-detail-fade">
            <div className="group relative aspect-square overflow-hidden rounded-2xl border border-hairline bg-surface">
              <div className="product-detail-pulse pointer-events-none absolute -right-16 -top-16 z-0 h-40 w-40 rounded-full bg-moss/6 blur-2xl" />

              {getImageUrl(images[activeImage]) ? (
                <img
                  key={getImageUrl(images[activeImage])}
                  src={getImageUrl(images[activeImage])}
                  alt={product.name}
                  className="product-detail-image relative z-10 h-full w-full object-cover"
                />
              ) : (
                <div className="relative z-10 flex h-full w-full items-center justify-center">
                  <div className="flex flex-col items-center gap-3 text-stone/50">
                    <ImageOff size={34} strokeWidth={1.2} />

                    <span className="text-[10px] uppercase tracking-[0.12em]">
                      {t("product_no_image", "No image")}
                    </span>
                  </div>
                </div>
              )}

              {hasDiscount && !isOutOfStock && (
                <span className="absolute left-4 top-4 z-20 rounded-full border border-moss bg-moss px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.08em] text-white shadow-sm">
                  -{discount}%
                </span>
              )}

              {product.free_delivery && !isOutOfStock && (
                <span className="absolute right-4 top-4 z-20 flex items-center gap-1.5 rounded-full border border-hairline/70 bg-surface/90 px-3 py-1.5 text-[9px] font-medium uppercase tracking-[0.06em] text-moss backdrop-blur-md">
                  <Truck size={11} strokeWidth={1.7} />
                  {t("product_free_delivery_badge", "Free delivery")}
                </span>
              )}

              {isOutOfStock && (
                <div className="absolute inset-0 z-20 flex items-center justify-center bg-paper/30 backdrop-blur-[2px]">
                  <span className="rounded-full border border-hairline bg-surface/90 px-5 py-2.5 text-[10px] font-medium uppercase tracking-[0.12em] text-stone shadow-sm">
                    {t("product_out_of_stock_badge", "Out of stock")}
                  </span>
                </div>
              )}

              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={previousImage}
                    aria-label="Previous image"
                    className="absolute left-3 sm:left-4 top-1/2 z-30 flex h-8 w-8 sm:h-9 sm:w-9 -translate-y-1/2 items-center justify-center rounded-full border border-hairline/70 bg-surface/90 text-ink opacity-90 lg:opacity-0 shadow-sm backdrop-blur-md transition-all duration-300 hover:bg-surface lg:group-hover:opacity-100"
                  >
                    <ChevronLeft size={17} />
                  </button>

                  <button
                    type="button"
                    onClick={nextImage}
                    aria-label="Next image"
                    className="absolute right-3 sm:right-4 top-1/2 z-30 flex h-8 w-8 sm:h-9 sm:w-9 -translate-y-1/2 items-center justify-center rounded-full border border-hairline/70 bg-surface/90 text-ink opacity-90 lg:opacity-0 shadow-sm backdrop-blur-md transition-all duration-300 hover:bg-surface lg:group-hover:opacity-100"
                  >
                    <ChevronRight size={17} />
                  </button>
                </>
              )}

              {images.length > 1 && (
                <div className="absolute bottom-4 right-4 z-20 rounded-full border border-hairline/70 bg-surface/85 px-3 py-1 text-[9px] font-mono text-stone backdrop-blur-md">
                  {activeImage + 1} / {images.length}
                </div>
              )}
            </div>

            {images.length > 1 && (
              <div className="scrollbar-hide mt-3 flex gap-2 overflow-x-auto">
                {images.map((image, index) => {
                  const imageUrl = getImageUrl(image);

                  return (
                    <button
                      key={image.public_id || image.id || imageUrl || index}
                      type="button"
                      onClick={() => setActiveImage(index)}
                      className={`relative h-16 w-16 sm:h-18.5 sm:w-18.5 shrink-0 overflow-hidden rounded-xl border transition-all duration-300 ${
                        index === activeImage
                          ? "border-moss shadow-[0_6px_20px_rgba(63,88,67,0.12)]"
                          : "border-hairline opacity-65 hover:border-moss/30 hover:opacity-100"
                      }`}
                    >
                      {imageUrl ? (
                        <img
                          src={imageUrl}
                          alt=""
                          className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-stone">
                          <ImageOff size={17} />
                        </div>
                      )}

                      {index === activeImage && (
                        <span className="absolute inset-0 border-2 border-moss/20" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="product-detail-fade lg:sticky lg:top-24">
            <div className="flex items-center justify-between gap-4">
              {product.brand ? (
                <Link
                  to={`/products?brand=${product.brand.slug || product.brand.id}`}
                  className="text-[10px] font-medium uppercase tracking-[0.14em] text-moss hover:underline transition-colors"
                >
                  {product.brand.name}
                </Link>
              ) : (
                <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-moss">
                  {product.category?.name || "Skincare"}
                </p>
              )}

              <button
                type="button"
                onClick={handleToggleFavorite}
                disabled={favPending || loading || !product}
                aria-label={favorited ? "Remove from favorites" : "Add to favorites"}
                aria-pressed={favorited}
                title={favorited ? "Remove from favorites" : "Add to favorites"}
                className={`flex h-9 w-9 items-center justify-center rounded-full border transition-all duration-300 ${
                  favorited
                    ? "border-moss/30 bg-moss-tint text-moss"
                    : "border-hairline bg-surface text-stone hover:border-moss/30 hover:text-moss"
                } disabled:opacity-50`}
              >
                <Heart
                  size={16}
                  strokeWidth={1.5}
                  className={favorited ? "fill-moss" : ""}
                />
              </button>
            </div>

            <h1 className="font-display text-[30px] font-medium leading-[1.15] text-ink lg:text-[34px]">
              {product.name}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-0.5 text-moss">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      size={13}
                      strokeWidth={1.5}
                      className={
                        star <= Math.round(rating)
                          ? "fill-moss text-moss"
                          : "text-hairline"
                      }
                    />
                  ))}
                </div>

                <span className="font-mono text-[12px] font-medium text-ink">
                  {rating.toFixed(1)}
                </span>
              </div>

              <span className="h-3 w-px bg-hairline" />

              <span className="text-[12px] text-stone">
                {reviewCount} {reviewCount === 1 ? t("product_review", "review") : t("product_reviews", "reviews")}
              </span>

              <span className="h-3 w-px bg-hairline" />

              <span className="font-mono text-[11px] text-stone">
                {product.volume_ml
                  ? `${product.volume_ml} ml`
                  : product.weight_g
                  ? `${product.weight_g} g`
                  : "50 ml"}
              </span>
            </div>

            <div className="my-6 h-px bg-hairline" />

            <div className="flex items-baseline gap-3">
              <span className="font-mono text-[26px] font-medium text-ink">
                ${formatPrice(finalPrice)}
              </span>

              {hasDiscount && (
                <>
                  <span className="font-mono text-[14px] text-stone/60 line-through">
                    ${formatPrice(price)}
                  </span>

                  <span className="rounded-full border border-moss/20 bg-moss-tint px-2.5 py-1 text-[9px] font-mono font-medium uppercase tracking-[0.06em] text-moss">
                    {t("product_save", "Save")} {discount}%
                  </span>
                </>
              )}
            </div>

            {product.description && (
              <p className="mt-6 text-[14px] leading-[1.8] text-stone">
                {product.description}
              </p>
            )}

            {skinTypes.length > 0 && (
              <div className="mt-6">
                <p className="mb-2.5 text-[10px] font-medium uppercase tracking-widest text-stone">
                  {t("product_suits_skin", "Suits these skin types")}
                </p>

                <div className="flex flex-wrap gap-2">
                  {skinTypes.map((skinType) => (
                    <span
                      key={skinType.id || skinType.name}
                      title={skinType.description || undefined}
                      className="rounded-full border border-hairline bg-moss-tint px-3 py-1.5 text-[11px] font-medium text-moss"
                    >
                      {skinType.name || skinType}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {product.free_delivery && (
              <div className="mt-4 flex items-center gap-2 text-[12px] font-medium text-moss">
                <Truck size={14} strokeWidth={1.75} />
                {t("product_free_delivery", "Free delivery on this item")}
              </div>
            )}

            <div className="mt-6">
              {isOutOfStock ? (
                <div className="flex items-center gap-2 text-[12px] font-medium text-clay">
                  <span className="h-1.5 w-1.5 rounded-full bg-clay" />
                  {t("product_out_of_stock", "Currently unavailable")}
                </div>
              ) : isLowStock ? (
                <div className="flex items-center gap-2 text-[12px] font-medium text-clay">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-clay" />
                  {t("product_only_left", `Only ${stock} left in stock`).replace("{count}", stock)}
                </div>
              ) : (
                <div className="flex items-center gap-2 text-[12px] font-medium text-moss">
                  <span className="h-1.5 w-1.5 rounded-full bg-moss" />
                  {t("product_in_stock", "In stock")}
                </div>
              )}
            </div>

            <div className="mt-7 flex gap-3">
              <div
                className={`flex h-12.5 items-center rounded-xl border ${
                  isOutOfStock
                    ? "border-hairline opacity-50"
                    : "border-hairline bg-surface"
                }`}
              >
                <button
                  type="button"
                  disabled={isOutOfStock || quantity <= 1}
                  onClick={decreaseQuantity}
                  className="flex h-full w-11 items-center justify-center text-stone transition-colors hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Minus size={14} strokeWidth={1.8} />
                </button>

                <span className="w-8 text-center font-mono text-[14px] text-ink">
                  {quantity}
                </span>

                <button
                  type="button"
                  disabled={isOutOfStock || quantity >= stock}
                  onClick={increaseQuantity}
                  className="flex h-full w-11 items-center justify-center text-stone transition-colors hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Plus size={14} strokeWidth={1.8} />
                </button>
              </div>

              <button
                type="button"
                onClick={handleAddToCart}
                disabled={adding || isOutOfStock}
                className={`group flex h-12.5 flex-1 items-center justify-center gap-2 rounded-xl border px-3 sm:px-5 text-[13px] font-medium text-white shadow-[0_10px_25px_rgba(63,88,67,0.14)] transition-all duration-300 ${
                  added
                    ? "border-moss-deep bg-moss-deep"
                    : "border-moss bg-moss hover:-translate-y-0.5 hover:bg-moss-deep hover:shadow-[0_14px_30px_rgba(63,88,67,0.22)]"
                } disabled:cursor-not-allowed disabled:opacity-50`}
              >
                {added ? (
                  <>
                    <Check size={16} strokeWidth={2} />
                    {t("product_added_to_cart", "Added to cart")}
                  </>
                ) : adding ? (
                  <>
                    <RefreshCw size={15} className="animate-spin" />
                    {t("product_adding", "Adding...")}
                  </>
                ) : (
                  <>
                    <ShoppingBag
                      size={16}
                      strokeWidth={1.7}
                      className="transition-transform duration-300 group-hover:-translate-y-0.5"
                    />
                    {t("product_add_to_cart", "Add to cart")}
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleToggleFavorite}
                disabled={favPending || loading || !product}
                aria-label={favorited ? t("product_favorite_remove", "Remove from favorites") : t("product_favorite_add", "Add to favorites")}
                aria-pressed={favorited}
                title={favorited ? t("product_favorite_remove", "Remove from favorites") : t("product_favorite_add", "Add to favorites")}
                className={`flex h-12.5 w-12.5 shrink-0 items-center justify-center rounded-xl border transition-all duration-300 ${
                  favorited
                    ? "border-moss/30 bg-moss-tint text-moss"
                    : "border-hairline bg-surface text-stone hover:border-moss/30 hover:text-moss hover:bg-paper"
                } disabled:cursor-not-allowed disabled:opacity-50`}
              >
                <Heart
                  size={18}
                  strokeWidth={1.6}
                  className={favorited ? "fill-moss text-moss" : ""}
                />
              </button>
            </div>

            {!isOutOfStock && quantity > 1 && (
              <div className="mt-3 flex items-center justify-between text-[11px] text-stone">
                <span>{t("product_quantity", "Quantity")}</span>

                <span className="font-mono text-ink">
                  ${formatPrice(totalPrice)}
                </span>
              </div>
            )}

            <div className="mt-8 grid grid-cols-1 divide-y divide-hairline border-y border-hairline">
              <ProductBenefit
                icon={Truck}
                title={t("product_fast_delivery", "Fast delivery")}
                text={
                  product.free_delivery
                    ? t("product_free_delivery", "Free delivery available")
                    : t("product_fast_delivery_desc", "Fast delivery in Phnom Penh")
                }
              />

              <ProductBenefit
                icon={ShieldCheck}
                title={t("product_verified_quality", "Verified quality")}
                text={t("product_verified_quality_desc", "Carefully selected skincare")}
              />

              <ProductBenefit
                icon={Leaf}
                title={t("product_skin_conscious", "Skin-conscious")}
                text={t("product_skin_conscious_desc", "Thoughtfully selected formulas")}
              />
            </div>
          </div>
        </div>

        <section className="mt-20 border-t border-hairline pt-14">
          <div className="grid gap-12 lg:grid-cols-[260px_1fr]">
            <div>
              <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-moss">
                {t("product_customer_feedback", "Customer feedback")}
              </p>

              <h2 className="mt-2 font-display text-[27px] font-medium text-ink">
                {t("product_reviews", "Reviews")}
              </h2>

              {reviewCount > 0 ? (
                <div className="mt-5">
                  <div className="flex items-center gap-3">
                    <span className="font-display text-[38px] text-ink">
                      {rating.toFixed(1)}
                    </span>

                    <div>
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            size={13}
                            strokeWidth={1.5}
                            className={
                              star <= Math.round(rating)
                                ? "fill-moss text-moss"
                                : "fill-hairline text-hairline"
                            }
                          />
                        ))}
                      </div>

                      <p className="mt-1 text-[10px] text-stone">
                        {t("product_based_on_reviews", `Based on ${reviewCount} reviews`)
                          .replace("{count}", reviewCount)
                          .replace("{reviews}", reviewCount === 1 ? t("product_review", "review") : t("product_reviews", "reviews"))}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="mt-5 text-[13px] leading-relaxed text-stone">
                  {t("product_no_reviews_desc", "Be the first to share your experience with this product.")}
                </p>
              )}
            </div>

            <div>
              {reviewsLoading ? (
                <ReviewsSkeleton />
              ) : reviews.length === 0 ? (
                <div className="rounded-2xl border border-hairline bg-surface px-6 py-10 text-center">
                  <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-hairline bg-moss-tint">
                    <Sparkles
                      size={17}
                      strokeWidth={1.4}
                      className="text-moss"
                    />
                  </div>

                  <p className="mt-4 text-[13px] font-medium text-ink">
                    {t("product_no_reviews", "No reviews yet")}
                  </p>

                  <p className="mt-1 text-[12px] text-stone">
                    {t("product_first_experience_prompt", "Your experience could be the first one shared here.")}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-hairline">
                  {reviews.map((review) => (
                    <ReviewItem key={review.id} review={review} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        <RelatedProducts
          products={relatedProducts}
          loading={relatedLoading}
          categoryId={categoryId}
        />

        <div className="mt-16 border-t border-hairline pt-7">
          <Link
            to="/products"
            className="group inline-flex items-center gap-2 text-[12px] font-medium text-stone transition-colors hover:text-moss"
          >
            <ArrowLeft
              size={13}
              className="transition-transform duration-300 group-hover:-translate-x-1"
            />
            {t("product_continue_shopping", "Continue shopping")}
          </Link>
        </div>
      </main>

      {showCartSheet && (
        <div
          className="cart-sheet-backdrop fixed inset-0 z-50 flex items-end bg-black/40"
          onClick={() => setShowCartSheet(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-sheet-title"
            className="cart-sheet-panel w-full rounded-t-3xl border-t border-hairline bg-surface px-6 pb-8 pt-4 shadow-2xl sm:mx-auto sm:max-w-lg"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mx-auto mb-5 h-1 w-12 rounded-full bg-hairline" />

            <div className="cart-sheet-content flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-moss/20 bg-moss-tint text-moss">
                <Check size={20} strokeWidth={2} />
              </div>

              <div>
                <h2
                  id="cart-sheet-title"
                  className="text-[18px] font-medium text-ink"
                >
                  {t("cart_item_added", "Added to your cart")}
                </h2>

                <p className="mt-1 text-[13px] text-stone">
                  {quantity} × {product.name}
                </p>
              </div>
            </div>

            <div className="cart-sheet-content mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setShowCartSheet(false)}
                className="rounded-xl border border-hairline px-4 py-3 text-[13px] font-medium text-ink transition-all duration-200 hover:bg-paper active:scale-[0.98]"
              >
                {t("product_continue_shopping", "Continue shopping")}
              </button>

              <Link
                to="/checkout"
                className="flex items-center justify-center gap-2 rounded-xl bg-moss px-4 py-3 text-[13px] font-medium text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-moss-deep active:translate-y-0 active:scale-[0.98]"
              >
                <ShoppingBag size={16} />
                {t("product_go_to_checkout", "Go to checkout")}
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function RelatedProducts({ products, loading, categoryId }) {
  const { t } = useLanguage();

  if (loading) {
    return (
      <section className="mt-20 border-t border-hairline pt-14">
        <div className="mb-8">
          <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-moss">
            {t("product_you_may_also_like", "You may also like")}
          </p>

          <h2 className="mt-2 font-display text-[27px] font-medium text-ink">
            {t("product_more_from_category", "More from this category")}
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="animate-pulse">
              <div className="aspect-square rounded-xl bg-hairline/30" />

              <div className="mt-3 h-3 w-16 rounded bg-hairline/40" />

              <div className="mt-2 h-4 w-full rounded bg-hairline/40" />

              <div className="mt-2 h-4 w-20 rounded bg-hairline/30" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (!products.length) {
    return null;
  }

  return (
    <section className="mt-20 border-t border-hairline pt-14">
      <div className="mb-8 flex items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-moss">
            {t("product_you_may_also_like", "You may also like")}
          </p>

          <h2 className="mt-2 font-display text-[27px] font-medium text-ink">
            {t("product_more_from_category", "More from this category")}
          </h2>
        </div>

        {categoryId && (
          <Link
            to={`/products?category_id=${categoryId}`}
            className="hidden text-[11px] font-medium text-stone transition-colors hover:text-moss sm:block"
          >
            {t("home_section_view_all", "View all")}
          </Link>
        )}
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4">
        {products.map((product) => (
          <RelatedProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}

function RelatedProductCard({ product }) {
  const image =
    product.images?.[0]?.url ||
    product.images?.[0]?.image_url ||
    product.image_url ||
    (typeof product.images?.[0] === "string" ? product.images[0] : null);

  const price = Number(product.price || 0);
  const discount = Number(product.discount || 0);

  const hasDiscount = discount > 0;

  const finalPrice = hasDiscount ? price - (price * discount) / 100 : price;

  return (
    <div className="group relative block">
      <Link to={`/products/${product.slug || product.id}`} className="block">
        <div className="relative aspect-square overflow-hidden rounded-xl border border-hairline bg-surface">
          {image ? (
            <img
              src={image}
              alt={product.name || "Product"}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-stone">
              <ImageOff size={22} strokeWidth={1.4} />
            </div>
          )}

          {hasDiscount && (
            <span className="absolute left-3 top-3 rounded-full border border-moss bg-moss px-2.5 py-1 text-[9px] font-mono font-medium text-white">
              -{discount}%
            </span>
          )}
        </div>

        <div className="pt-3">
          {product.brand?.name && (
            <p className="truncate text-[10px] uppercase tracking-[0.08em] text-stone">
              {product.brand.name}
            </p>
          )}

          <h3 className="mt-1 line-clamp-2 text-[13px] leading-snug text-ink transition-colors duration-200 group-hover:text-moss">
            {product.name}
          </h3>

          <div className="mt-2 flex items-center gap-2">
            <span className="font-mono text-[12px] text-ink">
              ${finalPrice.toFixed(2)}
            </span>

            {hasDiscount && (
              <span className="font-mono text-[10px] text-stone/50 line-through">
                ${price.toFixed(2)}
              </span>
            )}
          </div>
        </div>
      </Link>

      <div
        className="absolute right-2 top-2 z-10"
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
        }}
        onPointerDown={(event) => {
          event.stopPropagation();
        }}
      >
        <FavoriteButton productId={product.id} size={18} />
      </div>
    </div>
  );
}

function ProductBenefit({ icon: Icon, title, text }) {
  return (
    <div className="group flex items-center gap-3 py-4">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-hairline bg-moss-tint transition-all duration-300 group-hover:scale-105 group-hover:bg-moss">
        <Icon
          size={15}
          strokeWidth={1.5}
          className="text-moss transition-colors duration-300 group-hover:text-white"
        />
      </span>

      <div>
        <p className="text-[11px] font-medium text-ink">{title}</p>

        <p className="mt-0.5 text-[10px] text-stone">{text}</p>
      </div>
    </div>
  );
}

function ReviewItem({ review }) {
  const rating = Number(review.rating || 0);

  return (
    <article className="py-6 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-full border border-hairline bg-moss-tint">
            <span className="text-[10px] font-medium uppercase text-moss">
              {(review.user?.name || "U").charAt(0).toUpperCase()}
            </span>
          </div>

          <div>
            <p className="text-[12px] font-medium text-ink">
              {review.user?.name || "Customer"}
            </p>

            <p className="text-[10px] text-stone">
              {review.created_at
                ? new Date(review.created_at).toLocaleDateString()
                : ""}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-0.5">
          {[1, 2, 3, 4, 5].map((star) => (
            <Star
              key={star}
              size={11}
              strokeWidth={1.5}
              className={
                star <= rating
                  ? "fill-moss text-moss"
                  : "fill-hairline text-hairline"
              }
            />
          ))}
        </div>
      </div>

      {review.title && (
        <h3 className="mt-4 text-[13px] font-medium text-ink">
          {review.title}
        </h3>
      )}

      {review.comment && (
        <p className="mt-2 max-w-2xl text-[13px] leading-[1.75] text-stone">
          {review.comment}
        </p>
      )}
    </article>
  );
}

function ProductDetailSkeleton() {
  return (
    <div className="mx-auto max-w-6xl animate-pulse px-6 pb-20 pt-8">
      <div className="h-3 w-48 rounded bg-hairline/50" />

      <div className="mt-8 grid gap-10 lg:grid-cols-[1.05fr_.95fr] lg:gap-14">
        <div>
          <div className="aspect-square rounded-2xl bg-hairline/30" />

          <div className="mt-3 flex gap-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="h-18.5 w-18.5 rounded-xl bg-hairline/30"
              />
            ))}
          </div>
        </div>

        <div className="pt-2">
          <div className="h-3 w-20 rounded bg-hairline/50" />

          <div className="mt-4 h-10 w-4/5 rounded bg-hairline/50" />

          <div className="mt-5 h-4 w-32 rounded bg-hairline/40" />

          <div className="my-6 h-px bg-hairline" />

          <div className="h-7 w-28 rounded bg-hairline/50" />

          <div className="mt-6 space-y-2">
            <div className="h-3 w-full rounded bg-hairline/30" />
            <div className="h-3 w-11/12 rounded bg-hairline/30" />
            <div className="h-3 w-4/5 rounded bg-hairline/30" />
          </div>

          <div className="mt-7 h-3 w-24 rounded bg-hairline/40" />

          <div className="mt-7 flex gap-3">
            <div className="h-12.5 w-28 rounded-xl bg-hairline/40" />
            <div className="h-12.5 flex-1 rounded-xl bg-hairline/50" />
          </div>

          <div className="mt-8 space-y-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="h-14 rounded-xl bg-hairline/25" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function ReviewsSkeleton() {
  return (
    <div className="space-y-6">
      {Array.from({ length: 3 }).map((_, index) => (
        <div key={index} className="border-b border-hairline pb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-full bg-hairline/40" />

              <div>
                <div className="h-3 w-24 rounded bg-hairline/40" />

                <div className="mt-1 h-2 w-16 rounded bg-hairline/30" />
              </div>
            </div>

            <div className="h-3 w-20 rounded bg-hairline/30" />
          </div>

          <div className="mt-4 h-3 w-4/5 rounded bg-hairline/30" />

          <div className="mt-2 h-3 w-3/5 rounded bg-hairline/30" />
        </div>
      ))}
    </div>
  );
}
