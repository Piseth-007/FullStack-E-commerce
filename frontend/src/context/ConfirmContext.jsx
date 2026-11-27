import { createContext, useState, useCallback } from "react";
import { useLocation } from "react-router-dom";
import { AlertTriangle } from "lucide-react";
import { useLanguage } from "./useLanguage";

export const ConfirmContext = createContext();

export function ConfirmProvider({ children }) {
  const [dialog, setDialog] = useState(null);
  const location = useLocation();
  const isAdmin = location.pathname.startsWith("/admin");
  const { t, isKhmer } = useLanguage();

  const confirm = useCallback(
    (message, options = {}) => {
      return new Promise((resolve) => {
        setDialog({
          message,
          title: options.title || t("confirm_default_title", "Are you sure?"),
          confirmLabel:
            options.confirmLabel || t("admin_prod_delete_confirm_btn", "Delete"),
          danger: options.danger !== false,
          resolve,
        });
      });
    },
    [t],
  );

  const handleClose = (result) => {
    dialog?.resolve(result);
    setDialog(null);
  };

  return (
    <ConfirmContext.Provider value={{ confirm }}>
      {children}
      {dialog && (
        <div
          className={`fixed inset-0 z-50 flex items-center justify-center bg-ink/30 backdrop-blur-[2px] ${
            isAdmin ? "admin-theme" : ""
          } ${isKhmer ? "font-khmer" : ""}`}
          onClick={() => handleClose(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-surface border border-hairline p-6 w-full max-w-sm shadow-[0_8px_24px_rgba(33,31,27,0.12)] rounded-2xl"
          >
            <div
              className="w-10 h-10 border border-clay/20 bg-clay-tint flex items-center justify-center mb-4 rounded-xl"
            >
              <AlertTriangle
                size={18}
                className="text-clay"
                strokeWidth={1.75}
              />
            </div>
            <h3 className="font-display text-[17px] font-medium text-ink mb-1.5">
              {dialog.title}
            </h3>
            <p className="text-[13.5px] text-stone leading-relaxed mb-6">
              {dialog.message}
            </p>
            <div className="flex gap-2.5">
              <button
                onClick={() => handleClose(true)}
                className="flex-1 py-2.5 border border-clay bg-clay text-white text-[13.5px] font-medium hover:bg-clay/90 transition-colors shadow-xs rounded-xl"
              >
                {dialog.confirmLabel}
              </button>
              <button
                onClick={() => handleClose(false)}
                className="flex-1 py-2.5 border border-hairline text-ink text-[13.5px] font-medium hover:bg-paper transition-colors rounded-xl"
              >
                {t("checkout_cancel", "Cancel")}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}
