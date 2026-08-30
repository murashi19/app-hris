/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import { CheckCircle2, X, XCircle } from "lucide-react";
import { cx } from "../lib/format";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const notify = useCallback((message, variant = "success") => {
    const id = crypto.randomUUID();
    setToasts((items) => [...items, { id, message, variant }]);
    window.setTimeout(
      () => setToasts((items) => items.filter((item) => item.id !== id)),
      4000,
    );
  }, []);
  const value = useMemo(
    () => ({
      success: (message) => notify(message),
      error: (message) => notify(message, "error"),
    }),
    [notify],
  );
  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className="fixed right-4 top-4 z-[100] flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2"
        aria-live="polite"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={cx(
              "flex items-start gap-3 rounded-lg border bg-white p-4 shadow-lg",
              toast.variant === "error" ? "border-red-200" : "border-green-200",
            )}
          >
            {toast.variant === "error" ? (
              <XCircle className="mt-0.5 size-5 text-red-600" />
            ) : (
              <CheckCircle2 className="mt-0.5 size-5 text-green-600" />
            )}
            <p className="flex-1 text-sm text-neutral-700">{toast.message}</p>
            <button
              aria-label="Dismiss notification"
              onClick={() =>
                setToasts((items) =>
                  items.filter((item) => item.id !== toast.id),
                )
              }
            >
              <X className="size-4 text-neutral-400" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
