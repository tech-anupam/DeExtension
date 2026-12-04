"use client";

import { useEffect, useState } from "react";
import Icon from "@/components/Icon";

export type ToastVariant = "success" | "error" | "warning" | "info";

export interface ToastItem {
  id: string;
  title?: string;
  message: string;
  variant: ToastVariant;
  icon?: string;
  duration?: number;
  actionLabel?: string;
  onAction?: () => void;
}

interface ToastProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export default function Toast({ toasts, onDismiss }: ToastProps) {
  if (toasts.length === 0) return null;

  return (
    <div className="toast-container" role="region" aria-label="Notifications">
      {toasts.map((t) => (
        <ToastCard key={t.id} toast={t} onDismiss={() => onDismiss(t.id)} />
      ))}
    </div>
  );
}

function ToastCard({ toast, onDismiss }: { toast: ToastItem; onDismiss: () => void }) {
  const [progress, setProgress] = useState(100);
  const [isPaused, setIsPaused] = useState(false);
  const duration = toast.duration || 4500;

  useEffect(() => {
    if (isPaused) return;
    const step = 50;
    const interval = setInterval(() => {
      setProgress((prev) => {
        const next = prev - (step / duration) * 100;
        if (next <= 0) {
          clearInterval(interval);
          onDismiss();
          return 0;
        }
        return next;
      });
    }, step);

    return () => clearInterval(interval);
  }, [duration, isPaused, onDismiss]);

  const getIconName = () => {
    if (toast.icon) {
      if (toast.icon === "check_circle") return "check";
      return toast.icon;
    }
    switch (toast.variant) {
      case "success":
        return "check";
      case "error":
        return "error";
      case "warning":
        return "warning";
      case "info":
      default:
        return "info";
    }
  };

  return (
    <div
      className={`toast-card toast-${toast.variant}`}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      role="alert"
    >
      <div className={`toast-icon-badge badge-${toast.variant}`}>
        <Icon name={getIconName()} size={18} />
      </div>

      <div className="toast-content">
        {toast.title && <div className="toast-title">{toast.title}</div>}
        <div className="toast-message">{toast.message}</div>
      </div>

      {toast.actionLabel && toast.onAction && (
        <button
          className="toast-action-btn"
          onClick={() => {
            toast.onAction?.();
            onDismiss();
          }}
        >
          {toast.actionLabel}
        </button>
      )}

      <button className="toast-close-btn" onClick={onDismiss} aria-label="Close notification">
        <Icon name="close" size={16} />
      </button>

      <div className="toast-progress-track">
        <div
          className={`toast-progress-bar bar-${toast.variant}`}
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}
