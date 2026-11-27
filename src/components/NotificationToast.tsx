import React, { useEffect } from "react";
import { BellRing, X } from "lucide-react";
import type { AlertNotification } from "../hooks/useEsp32Telemetry";

interface NotificationToastProps {
  notification: AlertNotification | null;
  onDismiss: () => void;
}

export const NotificationToast: React.FC<NotificationToastProps> = ({
  notification,
  onDismiss,
}) => {
  useEffect(() => {
    if (!notification) return;
    const timer = setTimeout(() => onDismiss(), 5000);
    return () => clearTimeout(timer);
  }, [notification, onDismiss]);

  if (!notification) return null;

  return (
    <div
      role="alert"
      className="fixed bottom-4 right-4 z-50 max-w-sm w-[calc(100%-2rem)] rounded-xl border border-amber-400/50 bg-slate-900/95 text-white shadow-2xl p-4 backdrop-blur"
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 rounded-lg bg-amber-500/20 p-2 text-amber-400">
          <BellRing className="h-5 w-5" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-amber-300">{notification.title}</p>
          <p className="text-xs text-slate-200 mt-0.5">{notification.body}</p>
          <p className="text-[11px] text-slate-400 mt-1">
            {new Date(notification.timestamp).toLocaleTimeString()}
          </p>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="text-slate-400 hover:text-white p-1"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
