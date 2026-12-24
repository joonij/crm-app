"use client";

import { Plus, X, Landmark, Calendar, Copy, Sparkles } from "lucide-react";
import DonutChart from "./DonutChart";
import {
  PRESETS,
  PortfolioAssets,
  PresetKey,
  SectorKey,
  fmtNum,
  fmtKrShort,
} from "../constants";

interface TotalsObj {
  lumpB: number;
  lumpS: number;
  lumpI: number;
  lumpTotal: number;
  monB: number;
  monS: number;
  monI: number;
  monTotal: number;
}

interface Step3Props {
  beforeTotals: TotalsObj;
  afterAssets: PortfolioAssets;
  afterTotals: TotalsObj;
  activePreset: PresetKey | null;
  onApplyPreset: (key: PresetKey) => void;
  onCopyFromCurrent: () => void;
  onUpdateAfterItem: (
    sector: SectorKey,
    idx: number,
    field: "name" | "lump" | "monthly",
    value: string | number
  ) => void;
  onAddAfterItem: (sector: SectorKey) => void;
  onRemoveAfterItem: (sector: SectorKey, idx: number) => void;
}

const SECTOR_META: {
  key: SectorKey;
  title: string;
  accentBg: string;
  dotBg: string;
  textColor: string;
  rowBg: string;
  pillBg: string;
}[] = [
  {
    key: "bank",
    title: "은행사",
    accentBg: "bg-blue-600",
    dotBg: "bg-blue-600",
    textColor: "text-blue-600",
    rowBg: "bg-blue-50/70 border-blue-200",
    pillBg: "bg-blue-600",
  },
  {
    key: "sec",
    title: "증권사",
    accentBg: "bg-emerald-600",
    dotBg: "bg-emerald-600",
    textColor: "text-emerald-600",
    rowBg: "bg-emerald-50/70 border-emerald-200",
    pillBg: "bg-emerald-600",
  },
  {
    key: "ins",
    title: "보험사",
    accentBg: "bg-amber-600",
    dotBg: "bg-amber-600",
    textColor: "text-amber-600",
    rowBg: "bg-amber-50/70 border-amber-200",
    pillBg: "bg-amber-600",
  },
];

function fmtDiff(diff: number, suffix = "만") {
  if (diff === 0) return "변동없음";
  return `${diff > 0 ? "+" : "-"}${fmtNum(Math.abs(diff))}${suffix}`;
}

export default function Step3ProposalPlan({
  beforeTotals,
  afterAssets,
  afterTotals,
  activePreset,
  onApplyPreset,
  onCopyFromCurrent,
  onUpdateAfterItem,
  onAddAfterItem,
  onRemoveAfterItem,
}: Step3Props) {
  const lp = {
    bank: afterTotals.lumpTotal > 0 ? (afterTotals.lumpB / afterTotals.lumpTotal) * 100 : 0,
    sec: afterTotals.lumpTotal > 0 ? (afterTotals.lumpS / afterTotals.lumpTotal) * 100 : 0,
    ins: afterTotals.lumpTotal > 0 ? (afterTotals.lumpI / afterTotals.lumpTotal) * 100 : 0,
  };

  const mp = {
    bank: afterTotals.monTotal > 0 ? (afterTotals.monB / afterTotals.monTotal) * 100 : 0,
    sec: afterTotals.monTotal > 0 ? (afterTotals.monS / afterTotals.monTotal) * 100 : 0,
    ins: afterTotals.monTotal > 0 ? (afterTotals.monI / afterTotals.monTotal) * 100 : 0,
  };

  const afterLumpMap = {
    bank: afterTotals.lumpB,
    sec: afterTotals.lumpS,
    ins: afterTotals.lumpI,
  };
  const beforeLumpMap = {
    bank: beforeTotals.lumpB,
    sec: beforeTotals.lumpS,
    ins: beforeTotals.lumpI,
  };

  const afterMonMap = {
    bank: afterTotals.monB,
    sec: afterTotals.monS,
    ins: afterTotals.monI,
  };
  const beforeMonMap = {
    bank: beforeTotals.monB,
    sec: beforeTotals.monS,
    ins: beforeTotals.monI,
  };

  const lumpGap = afterTotals.lumpTotal - beforeTotals.lumpTotal;
  const monGap = afterTotals.monTotal - beforeTotals.monTotal;

  return (
    <section id="step03" className="space-y-5 scroll-mt-6">
      {/* 섹션 헤더 */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1.5">
          <span className="inline-block px-3 py-1 rounded-full text-xs font-extrabold bg-amber-600 text-white tracking-wider">
            STEP 03
          </span>
          <h2 className="text-xl sm:text-2xl font-black text-slate-800">
            맞춤 포트폴리오 리모델링 제안 (After)
          </h2>
          <p className="text-sm text-slate-500">
            성향 프리셋으로 초안을 잡거나 <strong className="text-slate-700">현재 자산을 불러와 상품별 금액을 직접 조정</strong>하세요.
          </p>
        </div>

        <button
          type="button"
          onClick={onCopyFromCurrent}
          className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-extrabold shadow-sm transition-colors"
        >
          <Copy className="w-4 h-4" /> STEP 01 현재 자산 그대로 불러오기
        </button>
      </div>

      {/* 프리셋 선택 바 + 총액 대조 배지 */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-sm font-extrabold text-slate-800">
            <Sparkles className="w-4 h-4 text-amber-500" />
            성향별 빠른 자동 배분
          </div>
          <div className="flex flex-wrap gap-2 text-xs font-extrabold tabular-nums">
            <span
              className={`px-2.5 py-1 rounded-lg border ${
                lumpGap === 0
                  ? "bg-blue-50 text-blue-700 border-blue-200"
                  : lumpGap > 0
                  ? "bg-rose-50 text-rose-700 border-rose-200"
                  : "bg-amber-50 text-amber-800 border-amber-200"
              }`}
            >
              목돈 제안 {fmtNum(afterTotals.lumpTotal)}만 (현재 대비 {fmtDiff(lumpGap)})
            </span>
            <span
              className={`px-2.5 py-1 rounded-lg border ${
                monGap === 0
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : monGap > 0
                  ? "bg-rose-50 text-rose-700 border-rose-200"
                  : "bg-amber-50 text-amber-800 border-amber-200"
              }`}
            >
              월저축 제안 {fmtNum(afterTotals.monTotal)}만 (현재 대비 {fmtDiff(monGap)})
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          {(Object.keys(PRESETS) as PresetKey[]).map((key) => {
            const p = PRESETS[key];
            const isActive = activePreset === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onApplyPreset(key)}
                className={`cursor-pointer text-left p-3 rounded-xl border transition-all ${
                  isActive
                    ? "bg-blue-50 border-blue-500 ring-1 ring-blue-200"
                    : "bg-slate-50 border-slate-200 hover:bg-white hover:border-slate-300"
                }`}
              >
                <div className="flex items-center gap-1.5 font-extrabold text-sm text-slate-900">
                  <span>{p.emoji}</span>
                  <span>{p.name}</span>
                </div>
                <div className="text-[11px] font-bold text-slate-500 mt-1 tabular-nums">
                  목돈 {p.lump.join("/")} · 월 {p.monthly.join("/")}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 상단: After 도넛 차트 2종 (Before 대비 증감 표시) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* 목돈(거치) After */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col justify-between gap-4">
          <div className="pb-3.5 border-b border-slate-100 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Landmark className="w-5 h-5 text-blue-600" />
              <h3 className="text-base sm:text-lg font-extrabold text-slate-800">
                제안 목돈 자산 비중 (After)
              </h3>
            </div>
            <span className="text-xs font-bold text-slate-400 tabular-nums">
              현재 {fmtNum(beforeTotals.lumpTotal)}만원
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-[196px_1fr] gap-5 items-center">
            <DonutChart
              bank={lp.bank}
              sec={lp.sec}
              ins={lp.ins}
              centerLabel="제안 목돈"
              centerKpi={fmtKrShort(afterTotals.lumpTotal)}
              centerSub={`${fmtNum(afterTotals.lumpTotal)}만원`}
            />
            <div className="space-y-2.5 min-w-0">
              {SECTOR_META.map((sec) => {
                const amt = afterLumpMap[sec.key];
                const diff = amt - beforeLumpMap[sec.key];
                const pct = lp[sec.key];
                return (
                  <div key={sec.key} className={`rounded-xl p-3 border ${sec.rowBg}`}>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className={`text-sm font-extrabold flex items-center gap-1.5 ${sec.textColor}`}>
                        <span className={`w-2.5 h-2.5 rounded-xs ${sec.dotBg}`} />
                        {sec.title}
                      </span>
                      <div className="flex items-center gap-1.5 tabular-nums">
                        <span
                          className={`text-[11px] font-bold ${
                            diff > 0 ? "text-emerald-600" : diff < 0 ? "text-rose-600" : "text-slate-400"
                          }`}
                        >
                          ({fmtDiff(diff)})
                        </span>
                        <span className="text-sm font-black text-slate-800">{fmtNum(amt)}만원</span>
                        <span className={`px-2 py-0.5 rounded-md text-xs font-extrabold text-white ${sec.pillBg}`}>
                          {pct.toFixed(1)}%
                        </span>
                      </div>
                    </div>
                    <div className="w-full h-1.5 bg-white/80 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${sec.dotBg}`}
                        style={{ width: `${pct.toFixed(1)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* 월 납입(적립) After */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col justify-between gap-4">
          <div className="pb-3.5 border-b border-slate-100 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-emerald-600" />
              <h3 className="text-base sm:text-lg font-extrabold text-slate-800">
                제안 월 저축 비중 (After)
              </h3>
            </div>
            <span className="text-xs font-bold text-slate-400 tabular-nums">
              현재 월 {fmtNum(beforeTotals.monTotal)}만원
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-[196px_1fr] gap-5 items-center">
            <DonutChart
              bank={mp.bank}
              sec={mp.sec}
              ins={mp.ins}
              centerLabel="제안 월저축"
              centerKpi={`월 ${fmtNum(afterTotals.monTotal)}만`}
              centerSub={`연 ${fmtNum(afterTotals.monTotal * 12)}만원`}
            />

            <div className="space-y-2.5 min-w-0">
              {SECTOR_META.map((sec) => {
                const amt = afterMonMap[sec.key];
                const diff = amt - beforeMonMap[sec.key];
                const pct = mp[sec.key];
                return (
                  <div key={sec.key} className={`rounded-xl p-3 border ${sec.rowBg}`}>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className={`text-sm font-extrabold flex items-center gap-1.5 ${sec.textColor}`}>
                        <span className={`w-2.5 h-2.5 rounded-xs ${sec.dotBg}`} />
                        {sec.title}
                      </span>
                      <div className="flex items-center gap-1.5 tabular-nums">
                        <span
                          className={`text-[11px] font-bold ${
                            diff > 0 ? "text-emerald-600" : diff < 0 ? "text-rose-600" : "text-slate-400"
                          }`}
                        >
                          ({fmtDiff(diff)})
                        </span>
                        <span className="text-sm font-black text-slate-800">월 {fmtNum(amt)}만원</span>
                        <span className={`px-2 py-0.5 rounded-md text-xs font-extrabold text-white ${sec.pillBg}`}>
                          {pct.toFixed(1)}%
                        </span>
                      </div>
                    </div>
                    <div className="w-full h-1.5 bg-white/80 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${sec.dotBg}`}
                        style={{ width: `${pct.toFixed(1)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* 하단: STEP 01과 동일한 3대 금융권 세부 상품 금액 입력 3열 카드 */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {SECTOR_META.map((sec) => (
          <div
            key={sec.key}
            className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex flex-col"
          >
            <div className={`h-1 w-full ${sec.accentBg}`} />

            <div className="p-4 border-b border-slate-100 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className={`text-base font-black flex items-center gap-2 ${sec.textColor}`}>
                  <span className={`w-2.5 h-2.5 rounded-xs ${sec.dotBg}`} />
                  {sec.title} (제안)
                </div>
                <span className="text-[11px] font-bold text-slate-400 tabular-nums">
                  현재: 목돈 {fmtNum(beforeLumpMap[sec.key])} / 월 {fmtNum(beforeMonMap[sec.key])}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5 tabular-nums">
                <span className="px-2.5 py-1 rounded-lg text-xs font-extrabold bg-blue-50 text-blue-700">
                  목돈 {fmtNum(afterLumpMap[sec.key])}만원 ({lp[sec.key].toFixed(0)}%)
                </span>
                <span className="px-2.5 py-1 rounded-lg text-xs font-extrabold bg-emerald-50 text-emerald-700">
                  월 {fmtNum(afterMonMap[sec.key])}만원 ({mp[sec.key].toFixed(0)}%)
                </span>
              </div>
            </div>

            <div className="grid grid-cols-[1fr_84px_84px_26px] gap-1.5 px-4 pt-3 pb-1.5 text-[11px] font-bold text-slate-400 border-b border-slate-50">
              <span>상품명</span>
              <span className="text-right">목돈(만원)</span>
              <span className="text-right">월저축(만원)</span>
              <span />
            </div>

            <div className="p-3 sm:p-4 space-y-2 flex-1">
              {afterAssets[sec.key].map((item, idx) => (
                <div key={item.id} className="grid grid-cols-[1fr_84px_84px_26px] gap-1.5 items-center">
                  {item.custom ? (
                    <input
                      type="text"
                      value={item.name}
                      onChange={(e) => onUpdateAfterItem(sec.key, idx, "name", e.target.value)}
                      placeholder="상품명"
                      className="w-full min-w-0 bg-slate-50 border border-slate-300 rounded-lg px-2 py-1.5 text-xs font-bold text-slate-800 outline-none focus:bg-white focus:border-blue-500"
                    />
                  ) : (
                    <span className="text-xs sm:text-sm font-semibold text-slate-700 truncate">
                      {item.name}
                    </span>
                  )}

                  <input
                    type="number"
                    min={0}
                    step={10}
                    value={item.lump}
                    onChange={(e) =>
                      onUpdateAfterItem(
                        sec.key,
                        idx,
                        "lump",
                        Math.max(0, Number(e.target.value) || 0)
                      )
                    }
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2 py-1.5 text-right text-xs sm:text-sm font-extrabold text-slate-800 tabular-nums outline-none focus:bg-white focus:border-blue-500"
                  />

                  <input
                    type="number"
                    min={0}
                    step={5}
                    value={item.monthly}
                    onChange={(e) =>
                      onUpdateAfterItem(
                        sec.key,
                        idx,
                        "monthly",
                        Math.max(0, Number(e.target.value) || 0)
                      )
                    }
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2 py-1.5 text-right text-xs sm:text-sm font-extrabold text-slate-800 tabular-nums outline-none focus:bg-white focus:border-emerald-500"
                  />

                  {item.custom ? (
                    <button
                      type="button"
                      onClick={() => onRemoveAfterItem(sec.key, idx)}
                      title="항목 삭제"
                      className="cursor-pointer w-6 h-6 rounded-md border border-slate-200 bg-white text-slate-400 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 flex items-center justify-center transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <div className="w-6 h-6" />
                  )}
                </div>
              ))}
            </div>

            <div className="px-4 pb-4">
              <button
                type="button"
                onClick={() => onAddAfterItem(sec.key)}
                className="cursor-pointer w-full py-2 rounded-xl border border-dashed border-slate-300 text-xs font-bold text-slate-500 hover:border-blue-500 hover:text-blue-600 hover:bg-blue-50/50 transition-colors flex items-center justify-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> 제안 항목 추가
              </button>
            </div>
          </div>
        ))}
      </div>
      
      {/* 참고용: 현재(Before) vs 제안(After) 한눈에 비교표 */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm overflow-x-auto">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-100">
          <h3 className="text-sm sm:text-base font-extrabold text-slate-800">
            📊 현재 자산 vs 제안 포트폴리오 비교 (참고용)
          </h3>
          <span className="text-xs font-bold text-slate-400">단위: 만원</span>
        </div>

        <table className="w-full text-xs sm:text-sm border-collapse tabular-nums min-w-[600px]">
          <thead>
            <tr className="bg-slate-50 text-slate-500 border-y border-slate-200">
              <th className="py-2.5 px-3 text-left font-bold">금융권</th>
              <th className="py-2.5 px-3 text-right font-bold">현재 목돈</th>
              <th className="py-2.5 px-3 text-right font-bold text-blue-700">제안 목돈</th>
              <th className="py-2.5 px-3 text-right font-bold">목돈 증감</th>
              <th className="py-2.5 px-3 text-right font-bold border-l border-slate-200">현재 월저축</th>
              <th className="py-2.5 px-3 text-right font-bold text-emerald-700">제안 월저축</th>
              <th className="py-2.5 px-3 text-right font-bold">월저축 증감</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {SECTOR_META.map((sec) => {
              const bLump = beforeLumpMap[sec.key];
              const aLump = afterLumpMap[sec.key];
              const dLump = aLump - bLump;

              const bMon = beforeMonMap[sec.key];
              const aMon = afterMonMap[sec.key];
              const dMon = aMon - bMon;

              return (
                <tr key={sec.key} className="hover:bg-slate-50/70">
                  <td className={`py-2.5 px-3 font-extrabold ${sec.textColor}`}>
                    <span className="inline-flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-xs ${sec.dotBg}`} />
                      {sec.title}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right text-slate-500 font-semibold">
                    {fmtNum(bLump)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-black text-slate-800">
                    {fmtNum(aLump)}
                  </td>
                  <td
                    className={`py-2.5 px-3 text-right font-extrabold ${
                      dLump > 0 ? "text-emerald-600" : dLump < 0 ? "text-rose-600" : "text-slate-400"
                    }`}
                  >
                    {fmtDiff(dLump, "")}
                  </td>
                  <td className="py-2.5 px-3 text-right text-slate-500 font-semibold border-l border-slate-200">
                    {fmtNum(bMon)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-black text-slate-800">
                    {fmtNum(aMon)}
                  </td>
                  <td
                    className={`py-2.5 px-3 text-right font-extrabold ${
                      dMon > 0 ? "text-emerald-600" : dMon < 0 ? "text-rose-600" : "text-slate-400"
                    }`}
                  >
                    {fmtDiff(dMon, "")}
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="bg-slate-100/80 border-t-2 border-slate-200 font-black text-slate-900">
              <td className="py-2.5 px-3">합계</td>
              <td className="py-2.5 px-3 text-right text-slate-600">{fmtNum(beforeTotals.lumpTotal)}</td>
              <td className="py-2.5 px-3 text-right text-blue-700">{fmtNum(afterTotals.lumpTotal)}</td>
              <td
                className={`py-2.5 px-3 text-right ${
                  lumpGap > 0 ? "text-emerald-600" : lumpGap < 0 ? "text-rose-600" : "text-slate-500"
                }`}
              >
                {fmtDiff(lumpGap, "")}
              </td>
              <td className="py-2.5 px-3 text-right text-slate-600 border-l border-slate-200">
                {fmtNum(beforeTotals.monTotal)}
              </td>
              <td className="py-2.5 px-3 text-right text-emerald-700">{fmtNum(afterTotals.monTotal)}</td>
              <td
                className={`py-2.5 px-3 text-right ${
                  monGap > 0 ? "text-emerald-600" : monGap < 0 ? "text-rose-600" : "text-slate-500"
                }`}
              >
                {fmtDiff(monGap, "")}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}