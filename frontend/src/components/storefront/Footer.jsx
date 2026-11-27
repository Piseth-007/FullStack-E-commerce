import { useState } from "react";
import { Link } from "react-router-dom";
import { Leaf, ArrowRight, ShieldCheck, Check, Languages, Loader2 } from "lucide-react";
import { createElement } from "react";
import api from "../../api/axios";
import { useStoreSettings } from "../../context/StoreSettingsContext";
import { useLanguage } from "../../context/useLanguage";
import { validateRealEmail } from "../../utils/emailValidation";
const SOCIAL_ICONS = {
  instagram: (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
    >
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  ),
  facebook: (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
    >
      <path d="M15 3h-2a5 5 0 0 0-5 5v3H6v4h2v6h4v-6h3l1-4h-4V8a1 1 0 0 1 1-1h3z" />
    </svg>
  ),
  twitter: (
    <svg viewBox="0 0 24 24" fill="currentColor" stroke="none">
      <path d="M18.9 3H21l-6.6 7.5L22 21h-6.3l-4.9-6.4L5.2 21H3l7-8-7-10h6.4l4.4 5.9L18.9 3zM17.8 19h1.2L7.9 5H6.6l11.2 14z" />
    </svg>
  ),
  youtube: (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
    >
      <rect x="2.5" y="6" width="19" height="12" rx="3" />
      <path d="M10.5 9.5 15 12l-4.5 2.5z" fill="currentColor" stroke="none" />
    </svg>
  ),
};

export default function Footer() {
  const store = useStoreSettings();
  const { t, language, setLanguage } = useLanguage();
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const [subscribing, setSubscribing] = useState(false);
  const [error, setError] = useState("");

  const handleSubscribe = async (e) => {
    e.preventDefault();
    setError("");

    const emailCheck = validateRealEmail(email);
    if (!emailCheck.isValid) {
      setError(emailCheck.error);
      return;
    }

    setSubscribing(true);
    try {
      await api.post("/newsletter/subscribe", { email: email.trim() });
      setSubscribed(true);
      setEmail("");
    } catch (err) {
      const msg =
        err.response?.data?.errors?.email?.[0] ||
        err.response?.data?.message ||
        t("footer_subscribe_err", "Failed to subscribe. Please try again.");
      setError(msg);
    } finally {
      setSubscribing(false);
    }
  };

  return (
    <footer className="border-t border-hairline bg-surface">
      {/* Newsletter strip */}
      <div className="border-b border-hairline bg-moss-tint">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div>
            <p className="font-display text-lg sm:text-[20px] font-medium text-ink mb-1">
              {t("footer_newsletter_title", "Skincare notes, in your inbox")}
            </p>
            <p className="text-xs sm:text-[13px] text-stone">
              {t("footer_newsletter_desc", "New arrivals, restocks, and the occasional ingredient deep-dive. No spam.")}
            </p>
          </div>

          {subscribed ? (
            <div className="flex items-center gap-2 text-[13.5px] font-medium text-moss-deep">
              <span className="w-6 h-6 rounded-full bg-surface flex items-center justify-center">
                <Check size={13} strokeWidth={2.5} />
              </span>
              {t("footer_subscribed", "You're on the list")}
            </div>
          ) : (
            <div className="w-full lg:w-auto max-w-sm">
              <form
                onSubmit={handleSubscribe}
                className="flex flex-col sm:flex-row w-full gap-2"
              >
                <input
                  type="email"
                  required
                  value={email}
                  disabled={subscribing}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError("");
                  }}
                  placeholder="you@example.com"
                  className="flex-1 min-w-0 px-4 py-2.5 rounded-xl border border-hairline bg-surface text-[13.5px] text-ink placeholder:text-stone/50 focus:outline-none focus:ring-2 focus:ring-moss/25 focus:border-moss transition-colors disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={subscribing}
                  className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-moss text-white text-[13px] font-medium hover:bg-moss-deep active:scale-[0.98] transition-all shrink-0 disabled:opacity-60"
                >
                  {subscribing ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span>{t("footer_subscribing", "Joining...")}</span>
                    </>
                  ) : (
                    <>
                      {t("footer_subscribe", "Subscribe")}
                      <ArrowRight size={14} strokeWidth={2} />
                    </>
                  )}
                </button>
              </form>
              {error && (
                <p className="mt-1.5 text-xs text-clay">{error}</p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Link columns */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 grid grid-cols-2 md:grid-cols-5 gap-8">
        <div className="col-span-2">
          <Link to="/" className="flex items-center gap-2 mb-3">
            {store.logo?.url ? (
              <img
                src={store.logo.url}
                alt=""
                className="h-7 w-7 rounded-md object-cover"
              />
            ) : (
              <Leaf size={18} className="text-moss" strokeWidth={1.75} />
            )}
            <span className="font-display text-[18px] font-medium text-ink">
              {store.name || "Botaniq"}
            </span>
          </Link>

          <p className="text-[13px] text-stone leading-relaxed max-w-xs mb-5">
            {t(
              "footer_brand_desc",
              "Thoughtfully formulated skincare for every skin type, made with clean ingredients and backed by real reviews.",
            )}
          </p>

          <div className="flex items-center gap-2">
            <SocialLink platform="instagram" label="Instagram" href="#" />
            <SocialLink platform="facebook" label="Facebook" href="#" />
            <SocialLink platform="twitter" label="Twitter" href="#" />
            <SocialLink platform="youtube" label="YouTube" href="#" />
          </div>
        </div>

        <FooterColumn
          title={t("footer_col_shop", "Shop")}
          links={[
            { label: t("nav_shop_all", "All products"), to: "/products" },
            { label: t("nav_categories", "Categories"), to: "/categories" },
            { label: t("nav_brands", "Brands"), to: "/brands" },
            {
              label: t("nav_best_rated", "Best rated"),
              to: "/products?has_rating=1&sort=rating",
            },
            {
              label: t("nav_promotions", "Promotions"),
              to: "/products?has_discount=1&sort=discount",
            },
          ]}
        />

        <FooterColumn
          title={t("footer_col_company", "Company")}
          links={[
            { label: t("nav_about", "About us"), to: "/about" },
            { label: t("nav_contact", "Contact"), to: "/contact" },
          ]}
        />

        <FooterColumn
          title={t("footer_col_account", "Account")}
          links={[
            { label: t("nav_orders", "My orders"), to: "/orders" },
            { label: t("nav_profile", "My profile"), to: "/profile" },
            { label: t("nav_signin", "Sign in"), to: "/login" },
          ]}
        />
      </div>

      {/* Bottom bar */}
      <div className="border-t border-hairline">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <p className="text-[12px] text-stone font-mono">
            © {new Date().getFullYear()} {store.name || "Botaniq"}. {t("footer_rights", "All rights reserved.")}
          </p>

          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-3.5 sm:gap-5">
            {/* Language switch */}
            <div className="flex items-center rounded-full border border-hairline bg-paper p-1 text-[11px] font-medium shadow-2xs">
              <button
                type="button"
                onClick={() => setLanguage("en")}
                className={`rounded-full px-2.5 py-0.5 transition-all duration-200 ${
                  language === "en"
                    ? "bg-moss text-white font-semibold shadow-xs"
                    : "text-stone hover:text-ink hover:bg-surface"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLanguage("km")}
                className={`rounded-full px-2.5 py-0.5 transition-all duration-200 ${
                  language === "km"
                    ? "bg-moss text-white font-semibold shadow-xs"
                    : "text-stone hover:text-ink hover:bg-surface"
                }`}
              >
                ខ្មែរ
              </button>
            </div>

            <Link
              to="/privacy"
              className="text-[12px] text-stone hover:text-ink transition-colors"
            >
              {t("footer_privacy", "Privacy Policy")}
            </Link>
            <Link
              to="/terms"
              className="text-[12px] text-stone hover:text-ink transition-colors"
            >
              {t("footer_terms", "Terms of Service")}
            </Link>

            <span className="flex items-center gap-1.5 text-[11px] font-medium text-stone">
              <ShieldCheck size={13} className="text-moss" strokeWidth={1.75} />
              {t("footer_secured_khqr", "Secured by KHQR")}
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({ title, links }) {
  return (
    <div>
      <p className="text-[11px] font-medium uppercase tracking-widest text-stone mb-4">
        {title}
      </p>
      <ul className="space-y-2.5">
        {links.map((link) => (
          <li key={link.to}>
            <Link
              to={link.to}
              className="text-[13px] text-ink hover:text-moss-deep transition-colors"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SocialLink({ platform, label, href }) {
  return createElement(
    "a",
    {
      href,
      target: "_blank",
      rel: "noopener noreferrer",
      "aria-label": label,
      className:
        "w-8 h-8 rounded-full border border-hairline flex items-center justify-center text-stone hover:text-moss hover:border-moss/40 hover:bg-moss-tint transition-colors [&>svg]:w-3.5 [&>svg]:h-3.5",
    },
    SOCIAL_ICONS[platform],
  );
}
