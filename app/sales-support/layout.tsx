// app/sales-support/layout.tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, Briefcase } from "lucide-react";

const PAGE_TITLES: Record<string, string> = {
  "/sales-support/portfolio": "3대 금융권 자산 포트폴리오 컨설팅",
};

export default function SalesSupportLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isHub = pathname === "/sales-support";
  const currentTitle = PAGE_TITLES[pathname] || "영업 지원 도구";

  return (
    <div className="w-full min-h-full">
      {!isHub && (
        <div className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-gray-200 px-4 md:px-8 py-3 print:hidden">
          <div className="max-w-[1320px] mx-auto flex items-center justify-between gap-3">
            <Link
              href="/sales-support"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-600 hover:text-blue-600 bg-slate-100 hover:bg-blue-50 px-3 py-1.5 rounded-xl transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              영업 지원 목록으로
            </Link>

            <div className="flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-slate-700 truncate">
              <Briefcase className="w-4 h-4 text-blue-600 shrink-0" />
              <span className="truncate">{currentTitle}</span>
            </div>
          </div>
        </div>
      )}

      {children}
    </div>
  );
}