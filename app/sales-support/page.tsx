// app/sales-support/page.tsx
"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Briefcase,
  Search,
  PieChart,
  Calculator,
  BookOpen,
  ChevronRight,
  Clock,
  Sparkles,
  Scale,
  PiggyBank,
  History,
  type LucideIcon,
} from "lucide-react";

type ToolCategory = "전체" | "포트폴리오" | "시뮬레이터" | "교육자료";

interface SalesTool {
  id: string;
  title: string;
  description: string;
  href: string;
  category: Exclude<ToolCategory, "전체">;
  icon: LucideIcon;
  accentBg: string;
  accentText: string;
  tags: string[];
  isReady: boolean;
  isNew?: boolean;
}

// ⭐️ 새 영업 지원 도구를 추가할 때 이 배열에만 항목을 추가하세요.
const SALES_TOOLS: SalesTool[] = [
  {
    id: "portfolio",
    title: "3대 금융권 자산 포트폴리오 컨설팅",
    description:
      "은행·증권·보험의 목돈(거치)과 월 납입(적립) 비중을 진단하고, 성향 테스트와 단리·복리·비과세 원리를 거쳐 맞춤 리밸런싱 플랜을 제안합니다.",
    href: "/sales-support/portfolio",
    category: "포트폴리오",
    icon: PieChart,
    accentBg: "bg-blue-50 border-blue-100",
    accentText: "text-blue-600",
    tags: ["Before/After 비교", "성향 테스트", "단리·복리·비과세"],
    isReady: true,
    isNew: true,
  },
  {
    id: "sim-historical",
    title: "은퇴 자산 시뮬레이터",
    description:
      "27년 실제 경제 위기와 금리·증시 변동을 체험하며 예·적금, 주식, 보험을 운용하고 A4 은퇴 자산 성적표를 발급합니다.",
    href: "/sales-support/simulator/historical",
    category: "시뮬레이터",
    icon: History,
    accentBg: "bg-blue-50 border-blue-100",
    accentText: "text-blue-600",
    tags: ["1998~2024 이슈", "자산 운용 체험", "A4 은퇴 성적표"],
    isReady: true,
    isNew: true,
  },
  {
    id: "sim-compare",
    title: "5년 납입 + 거치 커스텀 비교표",
    description:
      "적금→예금 풍차돌리기, 단기납 보험, 적립식 투자→거치 3가지 전략의 시점별 세후 수령액을 차트와 표로 비교합니다.",
    href: "/sales-support/simulator/compare",
    category: "시뮬레이터",
    icon: Scale,
    accentBg: "bg-indigo-50 border-indigo-100",
    accentText: "text-indigo-600",
    tags: ["5년납 비교", "단기납 보험", "세후 수익률"],
    isReady: true,
    isNew: true,
  },
  {
    id: "sim-pension",
    title: "맞춤형 연금 시뮬레이션",
    description:
      "납입·거치·수령 3단계와 국민연금 합산, 비과세·물가상승률 반영으로 65~100세 예상 월 수령액을 설계합니다.",
    href: "/sales-support/simulator/pension",
    category: "시뮬레이터",
    icon: PiggyBank,
    accentBg: "bg-emerald-50 border-emerald-100",
    accentText: "text-emerald-600",
    tags: ["연금 시뮬레이션", "국민연금 합산", "비과세·물가반영"],
    isReady: true,
    isNew: true,
  },
  {
    id: "tax-pension-guide",
    title: "절세·연금 상품 비교 안내서",
    description:
      "노란우산공제, 연금저축, 비과세 저축성보험 등 핵심 절세 상품의 공제 구조와 세후 실질 수익률을 고객에게 쉽게 설명하는 교육 자료입니다.",
    href: "/sales-support/guides/pension",
    category: "교육자료",
    icon: BookOpen,
    accentBg: "bg-amber-50 border-amber-100",
    accentText: "text-amber-600",
    tags: ["절세 전략", "연금저축", "노란우산공제"],
    isReady: false,
  },
];

const CATEGORIES: ToolCategory[] = ["전체", "포트폴리오", "시뮬레이터", "교육자료"];

export default function SalesSupportHubPage() {
  const [selectedCategory, setSelectedCategory] = useState<ToolCategory>("전체");
  const [searchTerm, setSearchTerm] = useState("");

  const filteredTools = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return SALES_TOOLS.filter((tool) => {
      const matchCategory = selectedCategory === "전체" || tool.category === selectedCategory;
      if (!matchCategory) return false;
      if (!q) return true;
      return (
        tool.title.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        tool.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [selectedCategory, searchTerm]);

  const readyCount = SALES_TOOLS.filter((t) => t.isReady).length;

  return (
    <div className="w-full mx-auto max-w-[1160px] space-y-6 p-4 md:p-8 pb-24">
      {/* 상단 헤더 */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-800 flex items-center gap-2">
            <Briefcase className="w-7 h-7 text-blue-600" />
            영업 지원
          </h1>
          <p className="mt-2 text-sm text-gray-500 font-medium">
            고객 대면·비대면 상담 시 바로 활용할 수 있는 인터랙티브 컨설팅 도구와 설명 자료를 모아두었습니다.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 bg-white border border-gray-200 px-3.5 py-2 rounded-xl shadow-xs text-xs font-bold text-slate-600">
          <Sparkles className="w-4 h-4 text-blue-600" />
          사용 가능한 도구 <strong className="text-blue-600">{readyCount}개</strong>
        </div>
      </div>

      {/* 검색 및 카테고리 필터 바 */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200/70 overflow-x-auto">
          {CATEGORIES.map((cat) => {
            const isActive = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`cursor-pointer px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold whitespace-nowrap transition-all ${
                  isActive
                    ? "bg-white text-blue-700 shadow-xs ring-1 ring-slate-200"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="도구명, 키워드로 검색..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-medium text-slate-800 focus:ring-2 focus:ring-blue-100 focus:border-blue-500 outline-none shadow-xs transition-all"
          />
        </div>
      </div>

      {/* 도구 카드 그리드 */}
      {filteredTools.length === 0 ? (
        <div className="py-16 text-center text-sm font-medium text-gray-400 bg-white border border-dashed border-gray-300 rounded-2xl">
          검색 조건에 맞는 영업 지원 도구가 없습니다.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredTools.map((tool) => {
            const Icon = tool.icon;

            const cardBody = (
              <div
                className={`h-full bg-white border rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5 transition-all ${
                  tool.isReady
                    ? "border-gray-200 shadow-sm hover:shadow-md hover:border-blue-300 group cursor-pointer"
                    : "border-gray-200/80 bg-slate-50/50 opacity-75 cursor-not-allowed"
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${tool.accentBg} ${tool.accentText}`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 text-[11px] font-bold">
                        {tool.category}
                      </span>
                      {tool.isReady && tool.isNew && (
                        <span className="px-2 py-1 rounded-lg bg-blue-600 text-white text-[10px] font-black tracking-wide">
                          NEW
                        </span>
                      )}
                      {!tool.isReady && (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-extrabold">
                          <Clock className="w-3 h-3" /> 준비중
                        </span>
                      )}
                    </div>
                  </div>

                  <div>
                    <h2 className="text-base sm:text-lg font-black text-slate-800 group-hover:text-blue-700 transition-colors leading-snug">
                      {tool.title}
                    </h2>
                    <p className="mt-2 text-xs sm:text-sm text-slate-500 leading-relaxed break-keep">
                      {tool.description}
                    </p>
                  </div>
                </div>

                <div className="space-y-3 pt-3 border-t border-slate-100">
                  <div className="flex flex-wrap gap-1.5">
                    {tool.tags.map((tag) => (
                      <span
                        key={tag}
                        className="text-[11px] font-semibold text-slate-500 bg-slate-100/80 px-2 py-0.5 rounded-md"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center justify-between text-xs font-extrabold">
                    {tool.isReady ? (
                      <>
                        <span className="text-blue-600">도구 실행하기</span>
                        <ChevronRight className="w-4 h-4 text-blue-600 group-hover:translate-x-1 transition-transform" />
                      </>
                    ) : (
                      <span className="text-slate-400">순차 업데이트 예정</span>
                    )}
                  </div>
                </div>
              </div>
            );

            return tool.isReady ? (
              <Link key={tool.id} href={tool.href} className="block h-full">
                {cardBody}
              </Link>
            ) : (
              <div key={tool.id} className="h-full">
                {cardBody}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}