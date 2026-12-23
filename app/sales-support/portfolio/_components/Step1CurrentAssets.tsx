"use client";

import { Plus, X, Landmark, Calendar } from "lucide-react";
import DonutChart from "./DonutChart";
import { PortfolioAssets, SectorKey, fmtNum, fmtKrShort } from "../constants";

interface Step1Props {
  assets: PortfolioAssets;
  totals: {
    lumpB: number;
    lumpS: number;
    lumpI: number;
    lumpTotal: number;
    monB: number;
    monS: number;
    monI: number;
    monTotal: number;
  };
  onUpdateItem: (
    sector: SectorKey,
    idx: number,
    field: "name" | "lump" | "monthly",
    value: string | number
  ) => void;
  onAddItem: (sector: SectorKey) => void;
  onRemoveItem: (sector: SectorKey, idx: number) => void;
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

export default function Step1CurrentAssets({
  assets,
  totals,
  onUpdateItem,
  onAddItem,
  onRemoveItem,
}: Step1Props) {
  const { lumpB, lumpS, lumpI, lumpTotal, monB, monS, monI, monTotal } = totals;

  const lp = {
    bank: lumpTotal > 0 ? (lumpB / lumpTotal) * 100 : 0,
    sec: lumpTotal > 0 ? (lumpS / lumpTotal) * 100 : 0,
    ins: lumpTotal > 0 ? (lumpI / lumpTotal) * 100 : 0,
  };

  const mp = {
    bank: monTotal > 0 ? (monB / monTotal) * 100 : 0,
    sec: monTotal > 0 ? (monS / monTotal) * 100 : 0,
    ins: monTotal > 0 ? (monI / monTotal) * 100 : 0,
  };

  const lumpDiag =
    lumpTotal <= 0
      ? { cls: "bg-slate-50 text-slate-600 border-slate-200", text: "아래에 현재 목돈 자산을 입력해 주세요" }
      : lp.bank > 50
      ? { cls: "bg-blue-50 text-blue-700 border-blue-200", text: "⚠️ 저금리 은행 목돈 편중 — 인플레이션 방어 및 분산 필요" }
      : lp.ins < 15
      ? { cls: "bg-amber-50 text-amber-700 border-amber-200", text: "⚠️ 장기 비과세·연금 자산 부족 — 노후 안전망 보강 권장" }
      : { cls: "bg-emerald-50 text-emerald-700 border-emerald-200", text: "✅ 목돈 자산 비교적 균형 배분 — 세부 절세 최적화 권장" };

  const monthDiag =
    monTotal <= 0
      ? { cls: "bg-slate-50 text-slate-600 border-slate-200", text: "아래에 매달 저축 중인 금액을 입력해 주세요" }
      : mp.bank >= 40
      ? { cls: "bg-blue-50 text-blue-700 border-blue-200", text: "⚠️ 단리 적금 비중 과다 — 복리 투자·장기 연금 분산 권장" }
      : mp.ins < 25
      ? { cls: "bg-amber-50 text-amber-700 border-amber-200", text: "⚠️ 월 노후·비과세 적립 부족 — 장기 연금 비중 확대 권장" }
      : { cls: "bg-emerald-50 text-emerald-700 border-emerald-200", text: "✅ 월 현금흐름 균형 우수 — 절세 한도 최적화 권장" };

  const lumpAmtMap = { bank: lumpB, sec: lumpS, ins: lumpI };
  const monAmtMap = { bank: monB, sec: monS, ins: monI };

  return (
    <section id="step01" className="space-y-5 scroll-mt-6">
      <div className="space-y-1.5">
        <span className="inline-block px-3 py-1 rounded-full text-xs font-extrabold bg-blue-600 text-white tracking-wider">
          STEP 01
        </span>
        <h2 className="text-xl sm:text-2xl font-black text-slate-800">현재 자산 현황 진단</h2>
        <p className="text-sm text-slate-500">
          예금처럼 묶어둔 <strong className="text-slate-700">목돈 자산</strong>과 매달 빠져나가는{" "}
          <strong className="text-slate-700">월 저축 자산</strong>을 나누어 정확히 진단합니다.
        </p>
      </div>

      {/* 상단: Before 도넛 차트 2종 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* 목돈(거치) Before */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col justify-between gap-4">
          <div className="pb-3.5 border-b border-slate-100 flex items-center gap-2">
            <Landmark className="w-5 h-5 text-blue-600" />
            <h3 className="text-base sm:text-lg font-extrabold text-slate-800">
              목돈 자산 비중
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-[196px_1fr] gap-5 items-center">
            <DonutChart
              bank={lp.bank}
              sec={lp.sec}
              ins={lp.ins}
              centerLabel="목돈 총액"
              centerKpi={fmtKrShort(lumpTotal)}
              centerSub={`${fmtNum(lumpTotal)}만원`}
            />

            <div className="space-y-2.5 min-w-0">
              {SECTOR_META.map((sec) => {
                const amt = lumpAmtMap[sec.key];
                const pct = lp[sec.key];
                return (
                  <div key={sec.key} className={`rounded-xl p-3 border ${sec.rowBg}`}>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className={`text-sm font-extrabold flex items-center gap-1.5 ${sec.textColor}`}>
                        <span className={`w-2.5 h-2.5 rounded-xs ${sec.dotBg}`} />
                        {sec.title}
                      </span>
                      <div className="flex items-center gap-1.5 tabular-nums">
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

          <div className={`px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold border ${lumpDiag.cls}`}>
            {lumpDiag.text}
          </div>
        </div>

        {/* 월 납입(적립) Before */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col justify-between gap-4">
          <div className="pb-3.5 border-b border-slate-100 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-emerald-600" />
            <h3 className="text-base sm:text-lg font-extrabold text-slate-800">
              월 저축 비중
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-[196px_1fr] gap-5 items-center">
            <DonutChart
              bank={mp.bank}
              sec={mp.sec}
              ins={mp.ins}
              centerLabel="월 저축 합계"
              centerKpi={`월 ${fmtNum(monTotal)}만`}
              centerSub={`연 ${fmtNum(monTotal * 12)}만원`}
            />

            <div className="space-y-2.5 min-w-0">
              {SECTOR_META.map((sec) => {
                const amt = monAmtMap[sec.key];
                const pct = mp[sec.key];
                return (
                  <div key={sec.key} className={`rounded-xl p-3 border ${sec.rowBg}`}>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className={`text-sm font-extrabold flex items-center gap-1.5 ${sec.textColor}`}>
                        <span className={`w-2.5 h-2.5 rounded-xs ${sec.dotBg}`} />
                        {sec.title}
                      </span>
                      <div className="flex items-center gap-1.5 tabular-nums">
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

          <div className={`px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold border ${monthDiag.cls}`}>
            {monthDiag.text}
          </div>
        </div>
      </div>

      {/* 하단: 3대 금융권 세부 상품 입력 3열 카드 */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {SECTOR_META.map((sec) => (
          <div
            key={sec.key}
            className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex flex-col"
          >
            <div className={`h-1 w-full ${sec.accentBg}`} />

            <div className="p-4 border-b border-slate-100 space-y-2">
              <div className={`text-base font-black flex items-center gap-2 ${sec.textColor}`}>
                <span className={`w-2.5 h-2.5 rounded-xs ${sec.dotBg}`} />
                {sec.title}
              </div>
              <div className="flex flex-wrap gap-1.5 tabular-nums">
                <span className="px-2.5 py-1 rounded-lg text-xs font-extrabold bg-blue-50 text-blue-700">
                  목돈 {fmtNum(lumpAmtMap[sec.key])}만원
                </span>
                <span className="px-2.5 py-1 rounded-lg text-xs font-extrabold bg-emerald-50 text-emerald-700">
                  월 {fmtNum(monAmtMap[sec.key])}만원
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
              {assets[sec.key].map((item, idx) => (
                <div key={item.id} className="grid grid-cols-[1fr_84px_84px_26px] gap-1.5 items-center">
                  {item.custom ? (
                    <input
                      type="text"
                      value={item.name}
                      onChange={(e) => onUpdateItem(sec.key, idx, "name", e.target.value)}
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
                      onUpdateItem(sec.key, idx, "lump", Math.max(0, Number(e.target.value) || 0))
                    }
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2 py-1.5 text-right text-xs sm:text-sm font-extrabold text-slate-800 tabular-nums outline-none focus:bg-white focus:border-blue-500"
                  />

                  <input
                    type="number"
                    min={0}
                    step={5}
                    value={item.monthly}
                    onChange={(e) =>
                      onUpdateItem(sec.key, idx, "monthly", Math.max(0, Number(e.target.value) || 0))
                    }
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2 py-1.5 text-right text-xs sm:text-sm font-extrabold text-slate-800 tabular-nums outline-none focus:bg-white focus:border-emerald-500"
                  />

                  {item.custom ? (
                    <button
                      type="button"
                      onClick={() => onRemoveItem(sec.key, idx)}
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
                onClick={() => onAddItem(sec.key)}
                className="cursor-pointer w-full py-2 rounded-xl border border-dashed border-slate-300 text-xs font-bold text-slate-500 hover:border-blue-500 hover:text-blue-600 hover:bg-blue-50/50 transition-colors flex items-center justify-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> 항목 추가
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}