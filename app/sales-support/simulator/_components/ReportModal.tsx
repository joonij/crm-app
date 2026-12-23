"use client";

import { Printer, RotateCcw, X } from "lucide-react";
import { ReportSnapshot } from "../types";
import { fmtKRW, fmtPct, fmtSigned, fmtYM } from "../constants";

interface ReportModalProps {
  isOpen: boolean;
  snapshot: ReportSnapshot | null;
  curY: number;
  curM: number;
  onClose: () => void;
  onReset: () => void;
}

const GRADES = [
  {
    code: "S",
    minBase: 700_000_000,
    label: "노블레스 파이어 은퇴",
    badgeCls: "bg-amber-500 text-white border-amber-600",
    boxCls: "bg-amber-50/70 border-amber-300 text-amber-950",
    lines: [
      "• 생활수준: 도심 핵심지 자가 유지와 여유로운 프리미엄 실버 라이프를 100세까지 안정적으로 누리는 최상위 구간입니다.",
      "• 여가/여행: 매년 해외여행과 취미 활동을 예산 걱정 없이 즐기며 수준 높은 문화생활을 이어갈 수 있습니다.",
      "• 의료/근로: 고액 의료·간병비도 자가 대비가 충분하며 추가 근로 없이 완전한 경제적 자유를 달성했습니다.",
    ],
  },
  {
    code: "A",
    minBase: 500_000_000,
    label: "여유로운 프리미엄 은퇴",
    badgeCls: "bg-emerald-600 text-white border-emerald-700",
    boxCls: "bg-emerald-50/70 border-emerald-300 text-emerald-950",
    lines: [
      "• 생활수준: 65세 은퇴 전 생활 수준을 안정적으로 유지하며 35년 노후를 편안하게 보낼 수 있습니다.",
      "• 여가/여행: 연 1~2회 해외여행과 정기적인 국내 여행·문화생활을 즐길 여력이 충분합니다.",
      "• 의료/근로: 표준 의료비 대비와 안정적 인출 관리가 가능해 추가 근로 부담 없이 은퇴 생활을 누립니다.",
    ],
  },
  {
    code: "B",
    minBase: 350_000_000,
    label: "안정적 중산층 은퇴",
    badgeCls: "bg-blue-600 text-white border-blue-700",
    boxCls: "bg-blue-50/70 border-blue-300 text-blue-950",
    lines: [
      "• 생활수준: 국민연금과 합산 시 부부 기준 적정 은퇴생활비를 무난히 충족하는 안정적 구간입니다.",
      "• 여가/여행: 정기적인 국내 여행과 합리적 예산 내 여가·취미 활동을 꾸준히 즐길 수 있습니다.",
      "• 의료/근로: 기본 생활은 안정적이며, 장기 간병비·고물가 대비 보험과 안전 인출 비중을 점검하면 좋습니다.",
    ],
  },
  {
    code: "C",
    minBase: 250_000_000,
    label: "표준 기본 은퇴",
    badgeCls: "bg-indigo-600 text-white border-indigo-700",
    boxCls: "bg-indigo-50/70 border-indigo-300 text-indigo-950",
    lines: [
      "• 생활수준: 기본 노후 생활비는 확보했으나 고정비 절감과 계획적인 소비 관리가 필요합니다.",
      "• 여가/여행: 국내 위주의 알뜰 여행과 지역 문화시설 중심의 소박한 여가 생활에 적합합니다.",
      "• 의료/근로: 65세 이후 가벼운 파트타임 소득이나 국민연금 수령 시점 조율을 병행하면 노후 안정성이 높아집니다.",
    ],
  },
  {
    code: "D",
    minBase: 180_000_000,
    label: "절약형 은퇴 (추가 근로 필요)",
    badgeCls: "bg-orange-500 text-white border-orange-600",
    boxCls: "bg-orange-50/70 border-orange-300 text-orange-950",
    lines: [
      "• 생활수준: 금융자산만으로는 35년 노후 생활비가 빠듯해 철저한 지출 통제가 필요합니다.",
      "• 여가/여행: 필수 생계비 위주로 가계를 운영해야 하며 여가 지출을 최소화해야 합니다.",
      "• 의료/근로: 돌발 의료비 대비 보험 점검과 함께 65세 이후 재취업(반퇴) 및 주택연금 활용이 권장됩니다.",
    ],
  },
  {
    code: "F",
    minBase: -Infinity,
    label: "은퇴 자금 부족 (재설계 필요)",
    badgeCls: "bg-rose-600 text-white border-rose-700",
    boxCls: "bg-rose-50/70 border-rose-300 text-rose-950",
    lines: [
      "• 생활수준: 중도해지·투자 손실 또는 장기 현금 방치로 100세 노후 자금이 크게 부족한 상태입니다.",
      "• 여가/여행: 기본 생계비 방어에 집중해야 하며 돌발 지출에 대한 대응력이 취약합니다.",
      "• 의료/근로: 지속적인 근로 소득 확보와 함께 장기·비과세 중심의 포트폴리오 재설계가 시급합니다.",
    ],
  },
];

export default function ReportModal({
  isOpen,
  snapshot,
  curY,
  curM,
  onClose,
  onReset,
}: ReportModalProps) {
  if (!isOpen || !snapshot) return null;

  const RETIRE_MONTHS = 35 * 12; // 65~100세 (420개월)
  const totalAsset = snapshot.totalRetireAsset;
  const totalPrin = snapshot.totalPrincipal;
  const totalProfit = totalAsset - totalPrin;
  const totalPct = totalPrin > 0 ? (totalProfit / totalPrin) * 100 : 0;
  const estMonthlyLiving = totalAsset / RETIRE_MONTHS;

  const FULL_PRINCIPAL = 174_000_000;
  const scale = snapshot.isComplete
    ? 1
    : Math.max(0.08, totalPrin / FULL_PRINCIPAL);

  const grade =
    GRADES.find((g) => {
      const threshold = g.minBase === -Infinity ? -Infinity : g.minBase * scale;
      return totalAsset >= threshold;
    }) ?? GRADES[GRADES.length - 1];

  const periodBadge = snapshot.isComplete
    ? "1998년 1월 ~ 2024년 12월 (27년 완주 · 최종 정산)"
    : `1998년 1월 ~ ${fmtYM(curY, curM)} (진행중 미리보기)`;

  const todayStr = new Date().toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 print:static print:bg-white print:p-0">
      <div className="w-full max-w-[224mm] max-h-[94vh] flex flex-col bg-slate-200 rounded-2xl shadow-2xl overflow-hidden border border-slate-300 print:max-h-none print:rounded-none print:border-0 print:shadow-none print:bg-white">
        {/* 상단 액션 바 (인쇄 시 숨김) */}
        <div className="bg-slate-900 text-white px-4 py-3 flex flex-wrap items-center justify-between gap-2 shrink-0 print:hidden">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-xs font-bold">
              A4 성적표
            </span>
            <h2 className="text-sm sm:text-base font-extrabold">
              1998~2024 은퇴 자산 성적표
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-extrabold transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              인쇄 / PDF 저장
            </button>
            <button
              type="button"
              onClick={() => {
                onReset();
                onClose();
              }}
              className="cursor-pointer inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              1998년 초기화
            </button>
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-colors"
            >
              <X className="w-3.5 h-3.5" />
              닫기
            </button>
          </div>
        </div>

        {/* 스크롤 가능한 A4 시트 */}
        <div className="flex-1 overflow-auto p-3 sm:p-6 flex justify-center items-start print:overflow-visible print:p-0">
          <div className="w-full max-w-[210mm] bg-white shadow-xl border border-slate-300 text-slate-800 p-6 sm:p-10 space-y-6 tabular-nums print:shadow-none print:border-0 print:p-6">
            {/* 1. 헤더 & 등급 배너 */}
            <div className="border-b-2 border-slate-900 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded bg-slate-900 text-white text-[10px] font-extrabold tracking-wider">
                    RETIREMENT REPORT
                  </span>
                  <span className="text-xs text-slate-500 font-semibold">
                    {periodBadge}
                  </span>
                </div>
                <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                  1998~2024 은퇴 자산 성적표
                </h1>
                <p className="text-xs font-bold text-blue-700">
                  65세 은퇴 ~ 100세(35년) 노후자금 시뮬레이션
                </p>
                <p className="text-[11px] text-slate-400">
                  발급일: {todayStr} · 초기자금 1,200만 원 + 매월 잉여자금 50만 원 기준
                </p>
              </div>
              <div
                className={`shrink-0 flex items-center gap-3.5 px-5 py-3 rounded-2xl border-2 ${grade.boxCls}`}
              >
                <div
                  className={`w-14 h-14 rounded-xl border-2 flex items-center justify-center text-3xl font-black shadow-sm ${grade.badgeCls}`}
                >
                  {grade.code}
                </div>
                <div>
                  <div className="text-[11px] font-bold opacity-75">최종 은퇴 등급</div>
                  <div className="text-base sm:text-lg font-black leading-tight mt-0.5">
                    {grade.label}
                  </div>
                </div>
              </div>
            </div>

            {/* 2. 핵심 KPI 3종 */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="rounded-2xl bg-slate-900 text-white p-4">
                <div className="text-xs text-slate-300 font-semibold">최종 세후 은퇴자산</div>
                <div className="text-2xl font-black text-emerald-300 mt-1">
                  {fmtKRW(totalAsset)}
                </div>
                <div className="text-[11px] text-slate-400 mt-1">
                  연금적립액 {fmtKRW(snapshot.pensionAccumTotal)} 포함
                </div>
              </div>
              <div className="rounded-2xl bg-blue-50/80 border border-blue-200 p-4">
                <div className="text-xs text-blue-800 font-semibold">
                  누적 투입원금 &amp; 세후 총 수익률
                </div>
                <div
                  className={`text-2xl font-black mt-1 ${
                    totalProfit >= 0 ? "text-blue-950" : "text-rose-600"
                  }`}
                >
                  {fmtPct(totalPct)}
                </div>
                <div className="text-[11px] text-slate-600 mt-1">
                  원금 {fmtKRW(totalPrin)} · 누적세금 -{fmtKRW(snapshot.totalTaxAll)}
                </div>
              </div>
              <div className="rounded-2xl bg-emerald-50/80 border border-emerald-200 p-4">
                <div className="text-xs text-emerald-800 font-semibold">
                  65~100세 예상 월 수령액
                </div>
                <div className="text-2xl font-black text-emerald-950 mt-1">
                  월 {fmtKRW(estMonthlyLiving)}
                </div>
                <div className="text-[11px] text-emerald-700 mt-1">
                  35년 (420개월) 균등 분할 기준
                </div>
              </div>
            </div>

            {/* 3. 은퇴 라이프 진단 */}
            <div className={`rounded-2xl border p-4 space-y-2 ${grade.boxCls}`}>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black">
                  {grade.code}등급 ({grade.label}) 은퇴 라이프 진단
                </h3>
                <span className="text-[11px] font-bold opacity-75">
                  생활수준 · 여가/여행 · 의료/근로
                </span>
              </div>
              <div className="space-y-1 text-xs leading-relaxed font-medium">
                {grade.lines.map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
              </div>
            </div>

            {/* 4. 카테고리별 상세 테이블 */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <h3 className="text-sm font-black text-slate-900">
                  65~100세 (35년) 상품 카테고리별 은퇴자산 및 월 수령액 예시
                </h3>
                <span className="text-[11px] text-slate-400">
                  카테고리별 최종 금액 ÷ 420개월
                </span>
              </div>
              <div className="border border-slate-200 rounded-xl overflow-x-auto">
                <table className="w-full min-w-[620px] text-left border-collapse text-xs">
                  <thead className="bg-slate-100 text-slate-600 font-bold border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3">상품 카테고리</th>
                      <th className="py-2.5 px-3 text-right">투입 원금</th>
                      <th className="py-2.5 px-3 text-right">환급금 / 적립금 / 세후 평가액</th>
                      <th className="py-2.5 px-3 text-right">수익률</th>
                      <th className="py-2.5 px-3 text-right">세금</th>
                      <th className="py-2.5 px-3 text-right bg-blue-50/80 text-blue-900 font-extrabold">
                        65~100세 월 수령액
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {snapshot.rows.map((r) => {
                      const hasActivity = r.val > 0 || r.midSellNet > 0;
                      const totalReturnVal = r.val + r.midSellNet;
                      const profit = totalReturnVal - r.prin;
                      const pct = r.prin > 0 ? (profit / r.prin) * 100 : 0;
                      const monthly35 = r.val / RETIRE_MONTHS;
                      const pctCls =
                        r.isCash || r.prin <= 0
                          ? "text-slate-400"
                          : profit > 0
                          ? "text-emerald-600"
                          : profit < 0
                          ? "text-rose-600"
                          : "text-slate-500";

                      return (
                        <tr
                          key={r.key}
                          className={`border-b border-slate-100 ${
                            !hasActivity ? "opacity-50 bg-slate-50/40" : ""
                          }`}
                        >
                          <td className="py-2.5 px-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-bold text-slate-900">{r.name}</span>
                              <span
                                className={`px-1.5 py-0.5 rounded border text-[10px] font-bold ${r.badgeCls}`}
                              >
                                {r.badge}
                              </span>
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-right text-slate-600">
                            {r.isCash ? "-" : fmtKRW(r.prin)}
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <div
                              className={`font-extrabold ${
                                r.isPension && r.val > 0
                                  ? "text-violet-900"
                                  : "text-slate-900"
                              }`}
                            >
                              {fmtKRW(r.val)}
                            </div>
                            {r.midSellNet > 0 && (
                              <div className="text-[10px] font-semibold text-blue-700 mt-0.5">
                                {r.isStock ? "중도매도 세후정산" : "중도수령/만기정산"}: +
                                {fmtKRW(r.midSellNet)}
                              </div>
                            )}
                          </td>
                          <td className={`py-2.5 px-3 text-right font-bold ${pctCls}`}>
                            {r.isCash || r.prin <= 0 ? (
                              "-"
                            ) : (
                              <>
                                <div>{fmtPct(pct)}</div>
                                <div className="text-[10px] font-medium">
                                  {fmtSigned(profit)}
                                </div>
                              </>
                            )}
                          </td>
                          <td
                            className={`py-2.5 px-3 text-right ${
                              r.tax > 0 ? "text-rose-600 font-semibold" : "text-slate-400"
                            }`}
                          >
                            {r.tax > 0 ? `-${fmtKRW(r.tax)}` : "0원"}
                          </td>
                          <td className="py-2.5 px-3 text-right bg-blue-50/40">
                            <span
                              className={`font-black text-[13px] ${
                                r.val <= 0 ? "text-slate-400" : "text-blue-950"
                              }`}
                            >
                              월 {fmtKRW(monthly35)}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-900 text-white font-bold">
                      <td className="py-3 px-3">합계 (총 은퇴자산)</td>
                      <td className="py-3 px-3 text-right">{fmtKRW(totalPrin)}</td>
                      <td className="py-3 px-3 text-right text-sm font-black">
                        {fmtKRW(totalAsset)}
                      </td>
                      <td
                        className={`py-3 px-3 text-right ${
                          totalProfit >= 0 ? "text-emerald-400" : "text-rose-400"
                        }`}
                      >
                        {fmtPct(totalPct)}
                      </td>
                      <td className="py-3 px-3 text-right text-rose-300">
                        -{fmtKRW(snapshot.totalTaxAll)}
                      </td>
                      <td className="py-3 px-3 text-right bg-blue-900/90">
                        <div className="text-sm font-black text-emerald-300">
                          월 {fmtKRW(estMonthlyLiving)}
                        </div>
                        <div className="text-[10px] font-normal text-blue-200">
                          35년 · 420개월
                        </div>
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
              <p className="text-[11px] text-slate-500">
                ※ 중도매도/만기 수령액은 보유 현금 또는 타 상품 재투자 자산에 이미 반영되어 있어 총합계에서 이중 합산되지 않습니다.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}