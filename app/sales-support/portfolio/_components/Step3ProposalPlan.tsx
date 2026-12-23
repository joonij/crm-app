"use client";

import { useState } from "react";
import { Landmark, Calendar, RefreshCw, ClipboardList, ChevronDown, ChevronUp } from "lucide-react";
import DonutChart from "./DonutChart";
import {
  PresetKey,
  PlanStatus,
  RatioSet,
  SectorKey,
  fmtNum,
  fmtKrLong,
  fmtKrShort,
} from "../constants";

interface Step3Props {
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
  activePreset: PresetKey | null;
  afterLump: RatioSet;
  afterMonth: RatioSet;
  targetMonthlyBudget: number;
  onApplyPreset: (key: PresetKey) => void;
  onChangeLumpRatio: (sector: SectorKey, val: number) => void;
  onChangeMonthRatio: (sector: SectorKey, val: number) => void;
  onNormalizeLump: () => void;
  onNormalizeMonth: () => void;
  onChangeTargetMonthlyBudget: (val: number) => void;
  onSyncMonthlyBudget: () => void;
}

const SLIDER_META: {
  key: SectorKey;
  title: string;
  cardCls: string;
  dotCls: string;
  textCls: string;
  accentCls: string;
}[] = [
  {
    key: "bank",
    title: "은행사",
    cardCls: "bg-blue-50/70 border-blue-200",
    dotCls: "bg-blue-600",
    textCls: "text-blue-600",
    accentCls: "accent-blue-600",
  },
  {
    key: "sec",
    title: "증권사",
    cardCls: "bg-emerald-50/70 border-emerald-200",
    dotCls: "bg-emerald-600",
    textCls: "text-emerald-600",
    accentCls: "accent-emerald-600",
  },
  {
    key: "ins",
    title: "보험사",
    cardCls: "bg-amber-50/70 border-amber-200",
    dotCls: "bg-amber-600",
    textCls: "text-amber-600",
    accentCls: "accent-amber-600",
  },
];

export default function Step3ProposalPlan({
  totals,
  activePreset,
  afterLump,
  afterMonth,
  targetMonthlyBudget,
  onApplyPreset,
  onChangeLumpRatio,
  onChangeMonthRatio,
  onNormalizeLump,
  onNormalizeMonth,
  onChangeTargetMonthlyBudget,
  onSyncMonthlyBudget,
}: Step3Props) {
  const [showCurrentRef, setShowCurrentRef] = useState(true);
  const [planStatuses, setPlanStatuses] = useState<Record<SectorKey, PlanStatus>>({
    bank: "adj",
    sec: "new",
    ins: "adj",
  });

  const [planMemos, setPlanMemos] = useState<Record<SectorKey, string>>({
    bank: "6개월 비상금만 유지, 초과 예·적금 이전",
    sec: "ISA 절세 한도 채우기 및 글로벌 ETF 적립식 분산",
    ins: "비과세 가능 한도 내 복리 연금으로 노후 기반 구축",
  });

  const [riskChecks, setRiskChecks] = useState({ bank: true, sec: true, ins: true });
  const [consultMemo, setConsultMemo] = useState(
    "예시 : 현재 은행 목돈(예금)과 월 적금 비중이 높은 편이므로, 생활비 6개월분 비상금만 은행에 유지하고 초과 목돈과 월 저축 여력은 증권사(ISA/ETF)와 보험사 10년 장기 비과세 연금으로 단계적 리밸런싱을 진행합니다."
  );

  const { lumpB, lumpS, lumpI, lumpTotal, monB, monS, monI, monTotal } = totals;

  const curLumpAmt: Record<SectorKey, number> = { bank: lumpB, sec: lumpS, ins: lumpI };
  const curMonthAmt: Record<SectorKey, number> = { bank: monB, sec: monS, ins: monI };

  const curLumpPct: Record<SectorKey, number> = {
    bank: lumpTotal > 0 ? (lumpB / lumpTotal) * 100 : 0,
    sec: lumpTotal > 0 ? (lumpS / lumpTotal) * 100 : 0,
    ins: lumpTotal > 0 ? (lumpI / lumpTotal) * 100 : 0,
  };

  const curMonthPct: Record<SectorKey, number> = {
    bank: monTotal > 0 ? (monB / monTotal) * 100 : 0,
    sec: monTotal > 0 ? (monS / monTotal) * 100 : 0,
    ins: monTotal > 0 ? (monI / monTotal) * 100 : 0,
  };

  const alSum = afterLump.bank + afterLump.sec + afterLump.ins;
  const amSum = afterMonth.bank + afterMonth.sec + afterMonth.ins;

  const getLumpProp = (k: SectorKey) =>
    alSum > 0 ? Math.round(lumpTotal * (afterLump[k] / alSum)) : 0;

  const getMonthProp = (k: SectorKey) =>
    amSum > 0 ? Math.round(targetMonthlyBudget * (afterMonth[k] / amSum)) : 0;

  return (
    <section id="step03" className="space-y-6 scroll-mt-6">
      <div className="space-y-1.5">
        <span className="inline-block px-3 py-1 rounded-full text-xs font-extrabold bg-amber-600 text-white tracking-wider">
          STEP 03
        </span>
        <h2 className="text-xl sm:text-2xl font-black text-slate-800">
          맞춤형 포트폴리오 제안
        </h2>
        <p className="text-sm text-slate-500">
          <strong className="text-slate-700">목돈</strong>과{" "}
          <strong className="text-slate-700">월 저축</strong>의 목표 비중을 각각 시뮬레이션하고 하단 실행 플랜으로 정리합니다.
        </p>
      </div>

      {/* Dual After Simulators */}
      {/* ⭐️ STEP 01 현재 자산 현황 (Before 참고용 패널) */}
      <div className="bg-slate-50 border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
        <button
          type="button"
          onClick={() => setShowCurrentRef((prev) => !prev)}
          className="cursor-pointer w-full flex items-center justify-between gap-3 px-5 py-3.5 bg-slate-100/70 hover:bg-slate-100 transition-colors text-left"
        >
          <div className="flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-slate-600 shrink-0" />
            <span className="text-xs sm:text-sm font-extrabold text-slate-800">
              현재 자산 현황
            </span>
            <span className="hidden sm:inline-block text-xs font-semibold text-slate-500">
              · 목돈 {fmtKrLong(lumpTotal)} / 월 저축 {fmtNum(monTotal)}만원
            </span>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-500">
            {showCurrentRef ? "접기" : "펼치기"}
            {showCurrentRef ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </span>
        </button>

        {showCurrentRef && (
          <div className="p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-2 gap-4 border-t border-slate-200/80">
            {/* 현재 목돈(거치) 요약 */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-slate-700 flex items-center gap-1.5">
                  <Landmark className="w-3.5 h-3.5 text-blue-600" />
                  현재 목돈 비중
                </span>
                <strong className="text-sm font-black text-slate-900 tabular-nums">
                  {fmtKrLong(lumpTotal)}
                </strong>
              </div>

              {/* 3대 금융권 비율 바 */}
              <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden flex">
                <div
                  style={{ width: `${curLumpPct.bank}%` }}
                  className="bg-blue-600 transition-all duration-300"
                  title={`은행 ${curLumpPct.bank.toFixed(1)}%`}
                />
                <div
                  style={{ width: `${curLumpPct.sec}%` }}
                  className="bg-emerald-600 transition-all duration-300"
                  title={`증권 ${curLumpPct.sec.toFixed(1)}%`}
                />
                <div
                  style={{ width: `${curLumpPct.ins}%` }}
                  className="bg-amber-600 transition-all duration-300"
                  title={`보험 ${curLumpPct.ins.toFixed(1)}%`}
                />
              </div>

              {/* 금융권별 현재 금액 & 비중 */}
              <div className="grid grid-cols-3 gap-2 pt-0.5 tabular-nums">
                {SLIDER_META.map((sec) => (
                  <div
                    key={sec.key}
                    className="bg-slate-50 border border-slate-100 rounded-lg px-2.5 py-2 text-center"
                  >
                    <div className="flex items-center justify-center gap-1 text-[11px] font-bold text-slate-500">
                      <span className={`w-2 h-2 rounded-xs ${sec.dotCls}`} />
                      {sec.title}
                    </div>
                    <div className={`text-xs sm:text-sm font-black mt-0.5 ${sec.textCls}`}>
                      {curLumpPct[sec.key].toFixed(1)}%
                    </div>
                    <div className="text-[11px] font-semibold text-slate-600">
                      {fmtNum(curLumpAmt[sec.key])}만원
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 현재 월 납입(적립) 요약 */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-slate-700 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                  현재 월 저축 비중
                </span>
                <strong className="text-sm font-black text-slate-900 tabular-nums">
                  월 {fmtNum(monTotal)}만원
                </strong>
              </div>

              {/* 3대 금융권 비율 바 */}
              <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden flex">
                <div
                  style={{ width: `${curMonthPct.bank}%` }}
                  className="bg-blue-600 transition-all duration-300"
                  title={`은행 ${curMonthPct.bank.toFixed(1)}%`}
                />
                <div
                  style={{ width: `${curMonthPct.sec}%` }}
                  className="bg-emerald-600 transition-all duration-300"
                  title={`증권 ${curMonthPct.sec.toFixed(1)}%`}
                />
                <div
                  style={{ width: `${curMonthPct.ins}%` }}
                  className="bg-amber-600 transition-all duration-300"
                  title={`보험 ${curMonthPct.ins.toFixed(1)}%`}
                />
              </div>

              {/* 금융권별 현재 금액 & 비중 */}
              <div className="grid grid-cols-3 gap-2 pt-0.5 tabular-nums">
                {SLIDER_META.map((sec) => (
                  <div
                    key={sec.key}
                    className="bg-slate-50 border border-slate-100 rounded-lg px-2.5 py-2 text-center"
                  >
                    <div className="flex items-center justify-center gap-1 text-[11px] font-bold text-slate-500">
                      <span className={`w-2 h-2 rounded-xs ${sec.dotCls}`} />
                      {sec.title}
                    </div>
                    <div className={`text-xs sm:text-sm font-black mt-0.5 ${sec.textCls}`}>
                      {curMonthPct[sec.key].toFixed(1)}%
                    </div>
                    <div className="text-[11px] font-semibold text-slate-600">
                      월 {fmtNum(curMonthAmt[sec.key])}만원
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Left: 목돈(거치) After */}
        <div className="bg-white border-2 border-blue-200 rounded-2xl p-5 shadow-sm flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <h3 className="text-base sm:text-lg font-extrabold text-slate-800 flex items-center gap-2">
              <Landmark className="w-5 h-5 text-blue-600" />
              목돈 제안 포트폴리오
            </h3>
            <span className="px-2.5 py-1 rounded-lg text-xs font-extrabold bg-blue-50 text-blue-700 tabular-nums">
              목돈 합계 {fmtKrLong(lumpTotal)}
            </span>
          </div>

          <div className="flex flex-col items-center gap-2">
            <DonutChart
              bank={afterLump.bank}
              sec={afterLump.sec}
              ins={afterLump.ins}
              centerLabel="목돈 제안"
              centerKpi={fmtKrShort(lumpTotal)}
              centerSub={`${afterLump.bank} : ${afterLump.sec} : ${afterLump.ins}`}
              labelColorClass="text-blue-600"
              subColorClass="text-blue-600"
            />
            <div className="flex justify-center gap-4 text-xs font-bold text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <i className="w-2.5 h-2.5 rounded-xs bg-blue-600 inline-block" />은행
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="w-2.5 h-2.5 rounded-xs bg-emerald-600 inline-block" />증권
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="w-2.5 h-2.5 rounded-xs bg-amber-600 inline-block" />보험
              </span>
            </div>
          </div>

          {alSum !== 100 && (
            <div className="flex flex-wrap items-center justify-between gap-2 bg-rose-50 border border-rose-200 text-rose-600 px-3.5 py-2.5 rounded-xl text-xs font-bold">
              <span>⚠️ 목돈 비중 합계가 {alSum}%입니다. 100%로 맞춰주세요.</span>
              <button
                type="button"
                onClick={onNormalizeLump}
                className="cursor-pointer bg-rose-600 hover:bg-rose-700 text-white px-3 py-1 rounded-lg text-xs font-extrabold transition-colors"
              >
                100% 자동 맞춤
              </button>
            </div>
          )}

          <div className="space-y-2.5">
            {SLIDER_META.map((sec) => {
              const targetPct = afterLump[sec.key];
              const diffPct = targetPct - curLumpPct[sec.key];
              const propAmt = getLumpProp(sec.key);
              const diffAmt = propAmt - curLumpAmt[sec.key];

              return (
                <div key={sec.key} className={`rounded-xl p-3.5 border space-y-2 ${sec.cardCls}`}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-xs ${sec.dotCls}`} />
                      <strong className="text-sm text-slate-800">{sec.title}</strong>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[11px] font-extrabold border tabular-nums ${
                          diffPct > 0.05
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : diffPct < -0.05
                            ? "bg-rose-50 text-rose-600 border-rose-200"
                            : "bg-white text-slate-500 border-slate-200"
                        }`}
                      >
                        {diffPct > 0.05 ? "+" : ""}
                        {diffPct.toFixed(1)}%p
                      </span>
                    </div>
                    <div className={`inline-flex items-center gap-1 font-extrabold tabular-nums ${sec.textCls}`}>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={targetPct}
                        onChange={(e) => onChangeLumpRatio(sec.key, Number(e.target.value) || 0)}
                        className="w-14 bg-white border border-slate-300 rounded-md px-1.5 py-0.5 text-right text-sm font-black text-slate-800 outline-none"
                      />
                      %
                    </div>
                  </div>

                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={targetPct}
                    onChange={(e) => onChangeLumpRatio(sec.key, Number(e.target.value) || 0)}
                    className={`w-full h-1.5 cursor-pointer ${sec.accentCls}`}
                  />

                  <div className="flex items-center justify-between text-xs sm:text-sm tabular-nums">
                    <span className="text-slate-600">
                      제안 <strong className="text-slate-900">{fmtNum(propAmt)}만원</strong>
                    </span>
                    <strong
                      className={
                        diffAmt > 0
                          ? "text-emerald-600"
                          : diffAmt < 0
                          ? "text-rose-600"
                          : "text-slate-500"
                      }
                    >
                      {diffAmt > 0
                        ? `+${fmtNum(diffAmt)}만원 증액`
                        : diffAmt < 0
                        ? `${fmtNum(diffAmt)}만원 이동`
                        : "변동 없음"}
                    </strong>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: 월 납입(적립) After */}
        <div className="bg-white border-2 border-emerald-200 rounded-2xl p-5 shadow-sm flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <h3 className="text-base sm:text-lg font-extrabold text-slate-800 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-emerald-600" />
              월 저축 제안 포트폴리오
            </h3>
            <div className="flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-xl text-xs font-bold text-emerald-800">
              <span>제안 월 총액</span>
              <input
                type="number"
                min={0}
                step={10}
                value={targetMonthlyBudget}
                onChange={(e) => onChangeTargetMonthlyBudget(Math.max(0, Number(e.target.value) || 0))}
                className="w-16 bg-white border border-emerald-300 rounded-md px-1.5 py-0.5 text-right text-sm font-black text-emerald-700 tabular-nums outline-none"
              />
              <span>만원</span>
              <button
                type="button"
                onClick={onSyncMonthlyBudget}
                title="현재 월 저축 합계와 동기화"
                className="cursor-pointer inline-flex items-center gap-0.5 bg-white hover:bg-emerald-600 hover:text-white text-emerald-700 border border-emerald-300 rounded-md px-2 py-0.5 text-[11px] font-bold transition-colors"
              >
                <RefreshCw className="w-3 h-3" /> 동기화
              </button>
            </div>
          </div>

          <div className="flex flex-col items-center gap-2">
            <DonutChart
              bank={afterMonth.bank}
              sec={afterMonth.sec}
              ins={afterMonth.ins}
              centerLabel="월 저축 제안"
              centerKpi={`월 ${fmtNum(targetMonthlyBudget)}만`}
              centerSub={`${afterMonth.bank} : ${afterMonth.sec} : ${afterMonth.ins}`}
              labelColorClass="text-emerald-600"
              subColorClass="text-emerald-600"
            />
            <div className="flex justify-center gap-4 text-xs font-bold text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <i className="w-2.5 h-2.5 rounded-xs bg-blue-600 inline-block" />은행
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="w-2.5 h-2.5 rounded-xs bg-emerald-600 inline-block" />증권
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="w-2.5 h-2.5 rounded-xs bg-amber-600 inline-block" />보험
              </span>
            </div>
          </div>

          {amSum !== 100 && (
            <div className="flex flex-wrap items-center justify-between gap-2 bg-rose-50 border border-rose-200 text-rose-600 px-3.5 py-2.5 rounded-xl text-xs font-bold">
              <span>⚠️ 월 저축 비중 합계가 {amSum}%입니다. 100%로 맞춰주세요.</span>
              <button
                type="button"
                onClick={onNormalizeMonth}
                className="cursor-pointer bg-rose-600 hover:bg-rose-700 text-white px-3 py-1 rounded-lg text-xs font-extrabold transition-colors"
              >
                100% 자동 맞춤
              </button>
            </div>
          )}

          <div className="space-y-2.5">
            {SLIDER_META.map((sec) => {
              const targetPct = afterMonth[sec.key];
              const diffPct = targetPct - curMonthPct[sec.key];
              const propAmt = getMonthProp(sec.key);
              const diffAmt = propAmt - curMonthAmt[sec.key];

              return (
                <div key={sec.key} className={`rounded-xl p-3.5 border space-y-2 ${sec.cardCls}`}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-xs ${sec.dotCls}`} />
                      <strong className="text-sm text-slate-800">{sec.title}</strong>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[11px] font-extrabold border tabular-nums ${
                          diffPct > 0.05
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : diffPct < -0.05
                            ? "bg-rose-50 text-rose-600 border-rose-200"
                            : "bg-white text-slate-500 border-slate-200"
                        }`}
                      >
                        {diffPct > 0.05 ? "+" : ""}
                        {diffPct.toFixed(1)}%p
                      </span>
                    </div>
                    <div className={`inline-flex items-center gap-1 font-extrabold tabular-nums ${sec.textCls}`}>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={targetPct}
                        onChange={(e) => onChangeMonthRatio(sec.key, Number(e.target.value) || 0)}
                        className="w-14 bg-white border border-slate-300 rounded-md px-1.5 py-0.5 text-right text-sm font-black text-slate-800 outline-none"
                      />
                      %
                    </div>
                  </div>

                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={targetPct}
                    onChange={(e) => onChangeMonthRatio(sec.key, Number(e.target.value) || 0)}
                    className={`w-full h-1.5 cursor-pointer ${sec.accentCls}`}
                  />

                  <div className="flex items-center justify-between text-xs sm:text-sm tabular-nums">
                    <span className="text-slate-600">
                      제안 <strong className="text-slate-900">월 {fmtNum(propAmt)}만원</strong>
                    </span>
                    <strong
                      className={
                        diffAmt > 0
                          ? "text-emerald-600"
                          : diffAmt < 0
                          ? "text-rose-600"
                          : "text-slate-500"
                      }
                    >
                      {diffAmt > 0
                        ? `월 +${fmtNum(diffAmt)}만원 증액`
                        : diffAmt < 0
                        ? `월 ${fmtNum(diffAmt)}만원 조정`
                        : "변동 없음"}
                    </strong>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 금융권별 세부 실행 플랜 테이블 */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm">
        <div className="pb-3.5 mb-4 border-b border-slate-100">
          <h3 className="text-base sm:text-lg font-extrabold text-slate-800">금융권별 세부 실행 플랜</h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            목돈과 월 저축의 현재 → 제안 금액이 실시간으로 자동 연동됩니다.
          </p>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full min-w-[780px] border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-extrabold text-slate-500">
                <th className="py-3 px-4 text-left w-[10%]">금융권</th>
                <th className="py-3 px-4 text-center w-[18%]">구분</th>
                <th className="py-3 px-4 text-right w-[21%]">목돈(거치) 현재 → 제안</th>
                <th className="py-3 px-4 text-right w-[21%]">월 저축 현재 → 제안</th>
                <th className="py-3 px-4 text-left w-[30%]">세부 실행 전략 및 메모</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {SLIDER_META.map((sec) => {
                const lumpProp = getLumpProp(sec.key);
                const lumpDiff = lumpProp - curLumpAmt[sec.key];
                const monProp = getMonthProp(sec.key);
                const monDiff = monProp - curMonthAmt[sec.key];
                const st = planStatuses[sec.key];

                return (
                  <tr key={sec.key}>
                    <td className={`py-3.5 px-4 font-black ${sec.textCls}`}>{sec.title}</td>
                    <td className="py-3.5 px-4 text-center">
                      <div className="inline-flex bg-slate-100 p-1 rounded-lg gap-1">
                        {(
                          [
                            { id: "keep", label: "유지", activeCls: "bg-blue-600 text-white" },
                            { id: "adj", label: "조정", activeCls: "bg-amber-600 text-white" },
                            { id: "new", label: "신규", activeCls: "bg-emerald-600 text-white" },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setPlanStatuses((prev) => ({ ...prev, [sec.key]: opt.id }))}
                            className={`cursor-pointer px-2.5 py-1 rounded-md text-xs font-bold transition-colors ${
                              st === opt.id ? opt.activeCls : "text-slate-500 hover:text-slate-800"
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right tabular-nums">
                      <div className="text-slate-700">
                        {fmtNum(curLumpAmt[sec.key])}만 →{" "}
                        <strong className={sec.textCls}>{fmtNum(lumpProp)}만원</strong>
                      </div>
                      <div
                        className={`text-xs font-extrabold ${
                          lumpDiff > 0
                            ? "text-emerald-600"
                            : lumpDiff < 0
                            ? "text-rose-600"
                            : "text-slate-400"
                        }`}
                      >
                        {lumpDiff > 0
                          ? `+${fmtNum(lumpDiff)}만원 증액`
                          : lumpDiff < 0
                          ? `${fmtNum(lumpDiff)}만원 이동`
                          : "변동 없음"}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right tabular-nums">
                      <div className="text-slate-700">
                        월 {fmtNum(curMonthAmt[sec.key])}만 →{" "}
                        <strong className={sec.textCls}>월 {fmtNum(monProp)}만원</strong>
                      </div>
                      <div
                        className={`text-xs font-extrabold ${
                          monDiff > 0
                            ? "text-emerald-600"
                            : monDiff < 0
                            ? "text-rose-600"
                            : "text-slate-400"
                        }`}
                      >
                        {monDiff > 0
                          ? `월 +${fmtNum(monDiff)}만원 증액`
                          : monDiff < 0
                          ? `월 ${fmtNum(monDiff)}만원 조정`
                          : "변동 없음"}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <input
                        type="text"
                        value={planMemos[sec.key]}
                        onChange={(e) => setPlanMemos((prev) => ({ ...prev, [sec.key]: e.target.value }))}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs sm:text-sm font-semibold text-slate-800 outline-none focus:bg-white focus:border-blue-500"
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 하단 2열: 3대 리스크 체크리스트 + 종합 상담 메모 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm">
          <h3 className="text-base sm:text-lg font-extrabold text-slate-800 pb-3 mb-4 border-b border-slate-100">
            3대 리스크 최종 점검
          </h3>
          <div className="space-y-3">
            <label className="flex items-start gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-xl cursor-pointer text-xs sm:text-sm">
              <input
                type="checkbox"
                checked={riskChecks.bank}
                onChange={(e) => setRiskChecks((prev) => ({ ...prev, bank: e.target.checked }))}
                className="w-4 h-4 mt-0.5 accent-blue-600 shrink-0"
              />
              <span className="text-slate-700 leading-relaxed">
                <strong className="text-blue-600">[은행]</strong> 예·적금 비중 과다 시 물가상승률(인플레이션) 및 이자소득세(15.4%)로 인한 실질가치 하락 점검
              </span>
            </label>
            <label className="flex items-start gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-xl cursor-pointer text-xs sm:text-sm">
              <input
                type="checkbox"
                checked={riskChecks.sec}
                onChange={(e) => setRiskChecks((prev) => ({ ...prev, sec: e.target.checked }))}
                className="w-4 h-4 mt-0.5 accent-blue-600 shrink-0"
              />
              <span className="text-slate-700 leading-relaxed">
                <strong className="text-emerald-600">[증권]</strong> 단기 긴급 자금의 변동성 노출 지양, 해외주식 양도세 및 절세 계좌(ISA·연금) 한도 사전 확인
              </span>
            </label>
            <label className="flex items-start gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-xl cursor-pointer text-xs sm:text-sm">
              <input
                type="checkbox"
                checked={riskChecks.ins}
                onChange={(e) => setRiskChecks((prev) => ({ ...prev, ins: e.target.checked }))}
                className="w-4 h-4 mt-0.5 accent-blue-600 shrink-0"
              />
              <span className="text-slate-700 leading-relaxed">
                <strong className="text-amber-600">[보험]</strong>{" "}
                <strong>완납 전까지 유동성이 떨어지므로</strong> 끝까지 유지 가능한 저축 여력 내 설계 및 장기 비과세·연금 활용 점검
              </span>
            </label>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col">
          <label
            htmlFor="consultMemo"
            className="text-base sm:text-lg font-extrabold text-slate-800 pb-3 mb-4 border-b border-slate-100"
          >
            종합 상담 의견 및 차기 리밸런싱 메모
          </label>
          <textarea
            id="consultMemo"
            value={consultMemo}
            onChange={(e) => setConsultMemo(e.target.value)}
            placeholder="상담 중 논의된 핵심 내용과 차기 점검 일정을 기록하세요."
            className="w-full flex-1 min-h-[175px] bg-slate-50 border border-slate-300 rounded-xl p-3.5 text-sm text-slate-800 leading-relaxed resize-y outline-none focus:bg-white focus:border-blue-500"
          />
        </div>
      </div>
    </section>
  );
}