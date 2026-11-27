import { useCallback, useEffect, useRef, useState } from "react";
import {
  Star,
  RefreshCw,
  PackageX,
  CheckCircle2,
  PackageCheck,
  Loader2,
  X,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import api from "../../api/axios";
import { useToast } from "../../context/useToast";
import { useLanguage } from "../../context/useLanguage";

const statusStyles = {
  pending: "bg-stone/10 text-stone",
  paid: "bg-moss-tint text-moss-deep",
  shipped: "bg-moss-tint text-moss-deep",
  completed: "bg-moss-tint text-moss-deep",
  cancelled: "bg-clay-tint text-clay",
};

const ORDERS_CACHE_KEY = "botaniq-orderhistory-v2";

// ─────────────────────────────────────────────
// Cache helpers
// ─────────────────────────────────────────────
function readOrdersCache() {
  try {
    const raw = sessionStorage.getItem(ORDERS_CACHE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.orders)) return null;

    const paidOrders = parsed.orders.filter(
      (order) =>
        order.payment_status === "paid" ||
        ["paid", "shipped", "completed"].includes(order.status),
    );

    return {
      orders: paidOrders,
      reviewableItems: parsed.reviewableItems || [],
      cachedAt: Number(parsed.cachedAt) || 0,
    };
  } catch {
    return null;
  }
}

function writeOrdersCache(orders, reviewableItems) {
  try {
    sessionStorage.setItem(
      ORDERS_CACHE_KEY,
      JSON.stringify({ orders, reviewableItems, cachedAt: Date.now() }),
    );
  } catch {
    // Ignore storage write error
  }
}

// ─────────────────────────────────────────────
// Order Skeleton
// ─────────────────────────────────────────────
function OrderSkeleton() {
  return (
    <div className="bg-surface border border-hairline rounded-xl p-5 animate-pulse">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="space-y-2">
          <div className="h-4 w-28 rounded bg-paper" />
          <div className="h-3 w-20 rounded bg-paper" />
        </div>

        <div className="h-6 w-20 rounded-md bg-paper" />
      </div>

      {/* Items */}
      <div className="space-y-3 border-t border-hairline pt-4">
        <div className="flex items-center justify-between">
          <div className="h-4 w-44 rounded bg-paper" />
          <div className="h-4 w-24 rounded bg-paper" />
        </div>

        <div className="flex items-center justify-between">
          <div className="h-4 w-36 rounded bg-paper" />
          <div className="h-4 w-24 rounded bg-paper" />
        </div>

        <div className="flex items-center justify-between">
          <div className="h-4 w-48 rounded bg-paper" />
          <div className="h-4 w-24 rounded bg-paper" />
        </div>
      </div>

      {/* Total */}
      <div className="flex justify-between border-t border-hairline pt-3 mt-3">
        <div className="h-4 w-12 rounded bg-paper" />
        <div className="h-4 w-16 rounded bg-paper" />
      </div>
    </div>
  );
}


function OrderHistorySkeleton() {
  return (
    <div className="max-w-3xl mx-auto px-6 py-10">
      {/* Page title skeleton */}
      <div className="h-8 w-40 rounded bg-surface animate-pulse mb-8" />

      {/* Order cards */}
      <div className="space-y-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <OrderSkeleton key={index} />
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// Error State
// ─────────────────────────────────────────────
function ErrorState({ message, onRetry }) {
  const { t } = useLanguage();
  const [retrying, setRetrying] = useState(false);

  const handleRetry = async () => {
    if (retrying) return;

    setRetrying(true);

    try {
      await onRetry();
    } finally {
      setRetrying(false);
    }
  };

  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-clay/15 bg-clay-tint px-4 py-3 text-[13px] text-clay">
      <span>{message}</span>

      <button
        type="button"
        onClick={handleRetry}
        disabled={retrying}
        className="flex shrink-0 items-center gap-1.5 font-medium underline underline-offset-2 transition-opacity hover:opacity-70 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <RefreshCw
          size={13}
          strokeWidth={1.75}
          className={retrying ? "animate-spin" : ""}
        />
        {retrying ? t("retrying", "Retrying") : t("retry", "Retry")}
      </button>
    </div>
  );
}

// ─────────────────────────────────────────────
// Order History
// ─────────────────────────────────────────────
export default function OrderHistory() {
  const cached = readOrdersCache();
  const { t, isKhmer } = useLanguage();

  const [orders, setOrders] = useState(cached?.orders ?? []);
  const [reviewableItems, setReviewableItems] = useState(
    cached?.reviewableItems ?? [],
  );

  const [loading, setLoading] = useState(!cached?.orders?.length);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);
  const [reviewForm, setReviewForm] = useState(null);
  const [confirmingOrder, setConfirmingOrder] = useState(null);
  const [updatingOrderId, setUpdatingOrderId] = useState(null);

  const { showToast } = useToast();
  const navigate = useNavigate();

  const mountedRef = useRef(false);
  const controllerRef = useRef(null);
  const hasDataRef = useRef((cached?.orders?.length ?? 0) > 0);

  const handleConfirmReceivedOrder = async () => {
    if (!confirmingOrder || updatingOrderId) return;
    setUpdatingOrderId(confirmingOrder.id);
    try {
      const res = await api.patch(
        `/orders/${confirmingOrder.id}/confirm-received`,
        { status: "completed" },
      );
      const updatedOrder = res.data?.order || {
        ...confirmingOrder,
        status: "completed",
      };

      const updatedOrders = orders.map((o) =>
        o.id === confirmingOrder.id ? { ...o, status: "completed" } : o,
      );
      setOrders(updatedOrders);
      writeOrdersCache(updatedOrders, reviewableItems);

      showToast(
        t(
          "order_marked_received_toast",
          "Order marked as received! Thank you for shopping with us.",
        ),
        "success",
      );

      setConfirmingOrder(null);

      // Re-fetch reviewable items so customer can immediately write reviews
      try {
        const reviewableRes = await api.get("/reviewable-items");
        const nextReviewable = reviewableRes.data || [];
        setReviewableItems(nextReviewable);
        writeOrdersCache(updatedOrders, nextReviewable);
      } catch {}
    } catch (err) {
      showToast(
        err.response?.data?.message ||
          t("order_confirm_err", "Failed to update order status"),
        "error",
      );
    } finally {
      setUpdatingOrderId(null);
    }
  };

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      controllerRef.current?.abort();
    };
  }, []);

  const loadOrders = useCallback(
    async ({ silent = false } = {}) => {
      controllerRef.current?.abort();

      const controller = new AbortController();
      controllerRef.current = controller;

      if (silent || hasDataRef.current) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError(false);

      try {
        const [ordersRes, reviewableRes] = await Promise.all([
          api.get("/orders", { signal: controller.signal }),
          api.get("/reviewable-items", { signal: controller.signal }),
        ]);

        if (!mountedRef.current) return;

        const rawOrders = ordersRes.data || [];
        const nextOrders = rawOrders.filter(
          (order) =>
            order.payment_status === "paid" ||
            ["paid", "shipped", "completed"].includes(order.status),
        );
        const nextReviewable = reviewableRes.data || [];

        hasDataRef.current = nextOrders.length > 0;

        setOrders(nextOrders);
        setReviewableItems(nextReviewable);

        writeOrdersCache(nextOrders, nextReviewable);
      } catch (err) {
        if (err?.name === "CanceledError" || err?.name === "AbortError") return;
        if (!mountedRef.current) return;

        setError(true);

        // Only toast on a foreground (non-silent) failure — a silent
        // background refresh failing shouldn't interrupt the user.
        if (!silent) {
          showToast(
            err.response?.data?.message || t("orders_err_load", "Failed to load orders"),
            "error",
          );
        }
      } finally {
        if (mountedRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [showToast],
  );

  // Initial load: render cached data immediately, refresh quietly.
  useEffect(() => {
    loadOrders({ silent: hasDataRef.current });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Refresh when tab regains focus (e.g. after completing checkout
  // in another tab, or coming back from an order detail page).
  const lastVisibilityRefresh = useRef(0);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState !== "visible") return;

      const now = Date.now();
      if (now - lastVisibilityRefresh.current < 30 * 1000) return;

      lastVisibilityRefresh.current = now;
      loadOrders({ silent: true });
    };

    document.addEventListener("visibilitychange", handleVisibility);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibility);
  }, [loadOrders]);

  const isReviewable = (productId) =>
    reviewableItems.some((item) => item.product_id === productId);

  const getOrderItemId = (productId) =>
    reviewableItems.find((item) => item.product_id === productId)?.id;

  const submitReview = async (e) => {
    e.preventDefault();

    try {
      await api.post("/reviews", {
        order_item_id: reviewForm.orderItemId,
        rating: reviewForm.rating,
        title: reviewForm.title,
        comment: reviewForm.comment,
      });

      showToast(t("orders_review_submitted", "Review submitted — thank you!"));

      setReviewableItems((prev) => {
        const next = prev.filter((item) => item.id !== reviewForm.orderItemId);
        writeOrdersCache(orders, next);
        return next;
      });

      setReviewForm(null);
    } catch (err) {
      showToast(
        err.response?.data?.message || t("orders_review_err", "Failed to submit review"),
        "error",
      );
    }
  };

  // ─────────────────────────────────────────────
  // Full-page skeleton — only when there's truly no
  // cached data to show yet.
  // ─────────────────────────────────────────────
  const showFullSkeleton = loading || (refreshing && orders.length === 0);

  if (showFullSkeleton) {
    return <OrderHistorySkeleton />;
  }

  return (
    <div className={`max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-10 ${isKhmer ? "font-khmer" : ""}`}>
      {/* Header */}
      <div className="flex items-center gap-3 mb-6 sm:mb-8">
        <h1 className="font-display text-[24px] sm:text-[28px] font-medium text-ink">
          {t("orders_title", "Your orders")}
        </h1>

        {refreshing && (
          <span className="flex items-center gap-1.5 text-[11px] uppercase tracking-widest text-stone/60">
            <RefreshCw size={11} className="animate-spin" />
            {t("home_updating", "Updating")}
          </span>
        )}
      </div>

      {/* Error (only when there's nothing cached to fall back on) */}
      {error && orders.length === 0 ? (
        <ErrorState
          message={t("orders_err_load_msg", "Couldn't load your orders.")}
          onRetry={() => loadOrders()}
        />
      ) : orders.length === 0 ? (
        <div className="flex flex-col items-center text-center py-16 sm:py-20 border border-dashed border-hairline rounded-2xl bg-surface px-4 sm:px-6">
          <div className="w-14 h-14 rounded-2xl border border-hairline bg-moss-tint flex items-center justify-center mb-4">
            <PackageX size={22} className="text-moss" strokeWidth={1.75} />
          </div>
          <p className="font-display text-[20px] font-medium text-ink mb-1">
            {t("orders_empty_title", "No orders found")}
          </p>
          <p className="text-[13.5px] text-stone mb-6 max-w-sm">
            {t(
              "orders_empty_desc",
              "You haven't placed any orders yet. Start exploring our collection.",
            )}
          </p>
          <Link
            to="/products"
            className="rounded-xl border border-moss bg-moss px-5 py-2.5 text-[13px] font-medium text-white transition-colors hover:bg-moss-deep shadow-xs"
          >
            {t("fav_browse", "Browse products")}
          </Link>
        </div>
      ) : (
        <div
          className={`space-y-4 transition-opacity duration-300 ${
            refreshing ? "opacity-70" : "opacity-100"
          }`}
        >
          {orders.map((order) => (
            <div
              key={order.id}
              role="link"
              tabIndex={0}
              onClick={() => navigate(`/orders/${order.id}`)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  navigate(`/orders/${order.id}`);
                }
              }}
              className="bg-surface border border-hairline rounded-xl p-4 sm:p-5 cursor-pointer hover:border-moss/40 transition-colors"
            >
              {/* Order Header */}
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="font-mono text-[14px] text-ink">
                    {t("orders_number", "Order #{id}", { id: order.id })}
                  </p>

                  <p className="text-[12px] text-stone">
                    {new Date(order.created_at).toLocaleDateString(
                      isKhmer ? "km-KH" : "en-US",
                    )}
                  </p>
                </div>

                <span
                  className={`text-[11px] font-medium uppercase tracking-wide px-2.5 py-1 rounded-full ${
                    statusStyles[order.status] || statusStyles.pending
                  }`}
                >
                  {t(`dash_status_${order.status}`, order.status)}
                </span>
              </div>

              {/* Order Items */}
              <div className="space-y-3 border-t border-hairline pt-4">
                {order.items?.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 sm:gap-4"
                  >
                    <p className="text-[13.5px] text-ink min-w-0 break-words flex-1">
                      {item.product_name} × {item.quantity}
                    </p>

                    {isReviewable(item.product_id) && (
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();

                          setReviewForm({
                            orderItemId: getOrderItemId(item.product_id),
                            productName: item.product_name,
                            rating: 5,
                            title: "",
                            comment: "",
                          });
                        }}
                        className="flex shrink-0 items-center gap-1 text-[12px] sm:text-[12.5px] font-medium text-moss hover:text-moss-deep transition-colors py-0.5"
                      >
                        <Star size={12} strokeWidth={2} />
                        {t("orders_write_review", "Write a review")}
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {/* Total & Action */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-3 mt-3">
                <div className="flex items-baseline gap-2">
                  <span className="text-[13.5px] font-medium text-ink">
                    {t("cart_total", "Total")}
                  </span>
                  <span className="font-mono text-[13.5px] font-semibold text-ink">
                    ${Number(order.total || 0).toFixed(2)}
                  </span>
                </div>

                {["shipped", "paid"].includes(order.status) && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setConfirmingOrder(order);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-moss/30 bg-moss-tint text-moss-deep hover:bg-moss hover:text-white text-[12px] font-medium transition-colors cursor-pointer"
                  >
                    <CheckCircle2 size={13} />
                    <span>{t("order_confirm_short_btn", "Confirm Received")}</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Review Modal */}
      {reviewForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/30 backdrop-blur-[2px] px-4"
          onClick={() => setReviewForm(null)}
        >
          <form
            onSubmit={submitReview}
            onClick={(e) => e.stopPropagation()}
            className="bg-surface border border-hairline rounded-xl p-6 w-full max-w-sm space-y-4"
          >
            <h3 className="font-display text-[17px] font-medium text-ink">
              {reviewForm.productName}
            </h3>

            {/* Rating */}
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() =>
                    setReviewForm({
                      ...reviewForm,
                      rating: n,
                    })
                  }
                  className="transition-transform hover:scale-110"
                  aria-label={`${n} star${n > 1 ? "s" : ""}`}
                >
                  <Star
                    size={22}
                    className={
                      n <= reviewForm.rating
                        ? "text-moss fill-moss"
                        : "text-hairline fill-hairline"
                    }
                  />
                </button>
              ))}
            </div>

            {/* Title */}
            <input
              type="text"
              placeholder={t("orders_review_title_placeholder", "Title (optional)")}
              value={reviewForm.title}
              onChange={(e) =>
                setReviewForm({
                  ...reviewForm,
                  title: e.target.value,
                })
              }
              className="w-full px-3 py-2 rounded-lg border border-hairline bg-paper text-[13.5px] text-ink placeholder:text-stone focus:outline-none focus:ring-2 focus:ring-moss/30"
            />

            {/* Comment */}
            <textarea
              placeholder={t("orders_review_comment_placeholder", "Share your experience…")}
              value={reviewForm.comment}
              onChange={(e) =>
                setReviewForm({
                  ...reviewForm,
                  comment: e.target.value,
                })
              }
              rows={3}
              className="w-full px-3 py-2 rounded-lg border border-hairline bg-paper text-[13.5px] text-ink placeholder:text-stone focus:outline-none focus:ring-2 focus:ring-moss/30 resize-none"
            />

            {/* Actions */}
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-lg bg-moss text-white text-[13.5px] font-medium hover:bg-moss-deep transition-colors"
              >
                {t("orders_review_submit", "Submit review")}
              </button>

              <button
                type="button"
                onClick={() => setReviewForm(null)}
                className="px-4 py-2.5 rounded-lg border border-hairline text-ink text-[13.5px] font-medium hover:bg-paper transition-colors"
              >
                {t("checkout_cancel", "Cancel")}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirm Order Received Modal */}
      {confirmingOrder && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-in fade-in duration-200"
          onClick={() => {
            if (!updatingOrderId) setConfirmingOrder(null);
          }}
        >
          <div
            className="bg-surface rounded-2xl max-w-[420px] w-full border border-hairline p-6 shadow-2xl animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 mb-4">
              <div className="w-12 h-12 rounded-2xl bg-moss-tint border border-moss/20 flex items-center justify-center text-moss">
                <PackageCheck size={24} strokeWidth={1.75} />
              </div>
              <button
                type="button"
                onClick={() => !updatingOrderId && setConfirmingOrder(null)}
                disabled={Boolean(updatingOrderId)}
                className="p-1 rounded-lg text-stone hover:text-ink transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <h3 className="font-display text-[18px] font-semibold text-ink mb-2">
              {t("order_confirm_modal_title", "Confirm Order Receipt")}
            </h3>

            <p className="text-[13px] text-stone leading-relaxed mb-3">
              {t(
                "order_confirm_modal_desc",
                `Are you sure you have received your order #${confirmingOrder.id} in good condition? This will update the status to Delivered.`,
              ).replace("{id}", confirmingOrder.id)}
            </p>

            <p className="text-[12px] text-moss bg-moss-tint/60 rounded-xl px-3 py-2 border border-moss/15 mb-6">
              ✓ {t("order_confirm_modal_hint", "Once confirmed, you will be able to review the items you received.")}
            </p>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmingOrder(null)}
                disabled={Boolean(updatingOrderId)}
                className="px-4 py-2.5 rounded-xl border border-hairline bg-paper text-stone hover:text-ink text-[13px] font-medium transition-colors cursor-pointer disabled:opacity-50"
              >
                {t("order_confirm_modal_cancel", "Not Yet")}
              </button>
              <button
                type="button"
                onClick={handleConfirmReceivedOrder}
                disabled={Boolean(updatingOrderId)}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-moss bg-moss text-white text-[13px] font-medium hover:bg-moss-deep transition-colors shadow-xs cursor-pointer disabled:opacity-50"
              >
                {updatingOrderId ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>{t("order_confirming", "Confirming...")}</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={15} />
                    <span>{t("order_confirm_modal_confirm", "Yes, Order Received")}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
