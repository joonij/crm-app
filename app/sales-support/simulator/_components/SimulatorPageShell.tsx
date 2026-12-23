"use client";

import { useState, useCallback, type ReactNode } from "react";
import { type LucideIcon } from "lucide-react";
import { ToastItem } from "../types";

type ActiveKey = "historical" | "compare" | "pension";

interface SimulatorPageShellProps {
  activeKey: ActiveKey;
  title: string;
  description: string;
  icon: LucideIcon;
  accentBg: string;
  children: (
    showToast: (msg: string, type?: "info" | "ok" | "warn") => void
  ) => ReactNode;
}


export default function SimulatorPageShell({
  activeKey,
  title,
  description,
  icon: Icon,
  accentBg,
  children,
}: SimulatorPageShellProps) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const showToast = useCallback(
    (msg: string, type: "info" | "ok" | "warn" = "info") => {
      const id = Date.now() + Math.random();
      setToasts((prev) => [...prev, { id, msg, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 2800);
    },
    []
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* 상단 헤더 */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4 print:hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3.5">
            <div
              className={`w-11 h-11 rounded-2xl text-white flex items-center justify-center shrink-0 shadow-sm ${accentBg}`}
            >
              <Icon className="w-5 h-5" />
            </div>
            <div>
              <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-slate-100 text-slate-600 mb-1">
                영업지원 시뮬레이터
              </span>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                {title}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                {description}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 실제 시뮬레이터 본문 */}
      {children(showToast)}

      {/* 공통 토스트 */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm pointer-events-none print:hidden">
        {toasts.map((t) => {
          const bgCls =
            t.type === "warn"
              ? "bg-rose-600"
              : t.type === "ok"
              ? "bg-emerald-600"
              : "bg-slate-900";
          return (
            <div
              key={t.id}
              className={`${bgCls} text-white text-xs sm:text-sm font-bold px-4 py-3 rounded-xl shadow-lg pointer-events-auto`}
            >
              {t.msg}
            </div>
          );
        })}
      </div>
    </div>
  );
}