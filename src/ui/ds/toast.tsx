"use client";

// Design-system Toast (design-system/components/Toast) and the one way to
// raise one: notify(). Announcements go through two live regions that exist
// before any toast does, so screen readers hear every one.

import { CircleCheck, CircleX, Info, TriangleAlert, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { create } from "zustand";

import { Button, IconButton } from "./button";
import { IconTile } from "./display";

export type ToastTone = "success" | "warning" | "danger";

export interface ToastOptions {
  title: string;
  description?: string;
  tone?: ToastTone;
  action?: { label: string; onSelect: () => void };
  /** Milliseconds; at least 6 s when there is an action (it pauses on hover or focus). */
  duration?: number;
}

interface Toast extends ToastOptions {
  id: number;
}

const MAX_VISIBLE = 3;
let nextId = 1;

const useToasts = create<{
  toasts: Toast[];
  polite: string;
  assertive: string;
}>(() => ({
  toasts: [],
  polite: "",
  assertive: "",
}));

export function notify(options: ToastOptions): number {
  const id = nextId++;
  const spoken = [options.title, options.description]
    .filter(Boolean)
    .join(". ");
  useToasts.setState(s => ({
    toasts: [...s.toasts, { ...options, id }].slice(-MAX_VISIBLE),
    ...(options.tone === "danger" ? { assertive: spoken } : { polite: spoken }),
  }));
  return id;
}

export function dismissToast(id: number): void {
  useToasts.setState(s => ({ toasts: s.toasts.filter(t => t.id !== id) }));
}

const ICONS = {
  success: CircleCheck,
  warning: TriangleAlert,
  danger: CircleX,
} as const;

export function Toaster() {
  const { toasts, polite, assertive } = useToasts();
  return (
    <>
      <div className="sr-only" role="status" aria-live="polite">
        {polite}
      </div>
      <div className="sr-only" role="alert" aria-live="assertive">
        {assertive}
      </div>
      <section className="tg-toaster" aria-label="Notifications">
        {toasts.map(t => (
          <ToastItem key={t.id} toast={t} />
        ))}
      </section>
    </>
  );
}

function ToastItem({ toast }: { toast: Toast }) {
  const Icon = toast.tone ? ICONS[toast.tone] : Info;
  const duration = Math.max(
    toast.duration ?? (toast.action ? 8000 : 4000),
    toast.action ? 6000 : 0
  );
  const [paused, setPaused] = useState(false);
  const remaining = useRef(duration);

  // Counts down only while not hovered or focused.
  useEffect(() => {
    if (paused) return;
    const started = Date.now();
    const timer = setTimeout(() => dismissToast(toast.id), remaining.current);
    return () => {
      clearTimeout(timer);
      remaining.current -= Date.now() - started;
    };
  }, [paused, toast.id]);

  return (
    <div
      className="tg-glass-overlay tg-toast animate-in fade-in-0 slide-in-from-bottom-2"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={e => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null))
          setPaused(false);
      }}
    >
      <IconTile tone={toast.tone}>
        <Icon className="tg-icon" aria-hidden="true" />
      </IconTile>
      <span className="tg-toast__text">
        <span className="tg-toast__title">{toast.title}</span>
        {toast.description && (
          <span className="tg-toast__desc">{toast.description}</span>
        )}
      </span>
      {toast.action && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            toast.action!.onSelect();
            dismissToast(toast.id);
          }}
        >
          {toast.action.label}
        </Button>
      )}
      <IconButton
        label="Dismiss"
        size="sm"
        onClick={() => dismissToast(toast.id)}
      >
        <X className="tg-icon" aria-hidden="true" />
      </IconButton>
    </div>
  );
}
