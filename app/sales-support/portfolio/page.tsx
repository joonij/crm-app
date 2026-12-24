"use client";

import { useState, useMemo, useRef } from "react";
import { RotateCcw, Database, PieChart } from "lucide-react";
import {
  EMPTY_ASSETS,
  SAMPLE_ASSETS,
  PRESETS,
  PortfolioAssets,
  PresetKey,
  SectorKey,
  cloneAssets,
  fmtKrLong,
  fmtNum,
} from "./constants";
import Step1CurrentAssets from "./_components/Step1CurrentAssets";
import Step2EducationAndQuiz from "./_components/Step2EducationAndQuiz";
import Step3ProposalPlan from "./_components/Step3ProposalPlan";

function calcTotals(data: PortfolioAssets) {
  const lumpB = data.bank.reduce((a, x) => a + (Number(x.lump) || 0), 0);
  const lumpS = data.sec.reduce((a, x) => a + (Number(x.lump) || 0), 0);
  const lumpI = data.ins.reduce((a, x) => a + (Number(x.lump) || 0), 0);

  const monB = data.bank.reduce((a, x) => a + (Number(x.monthly) || 0), 0);
  const monS = data.sec.reduce((a, x) => a + (Number(x.monthly) || 0), 0);
  const monI = data.ins.reduce((a, x) => a + (Number(x.monthly) || 0), 0);

  return {
    lumpB,
    lumpS,
    lumpI,
    lumpTotal: lumpB + lumpS + lumpI,
    monB,
    monS,
    monI,
    monTotal: monB + monS + monI,
  };
}

// 프리셋 비율(%)을 현재 총 목돈·월저축 금액으로 환산해 상품 리스트에 자동 배분
function buildPresetAssets(
  baseTotals: { lumpTotal: number; monTotal: number },
  key: PresetKey
): PortfolioAssets {
  const p = PRESETS[key];
  const next = cloneAssets(EMPTY_ASSETS);

  const lumpB = Math.round((baseTotals.lumpTotal * p.lump[0]) / 100);
  const lumpS = Math.round((baseTotals.lumpTotal * p.lump[1]) / 100);
  const lumpI = Math.max(0, baseTotals.lumpTotal - lumpB - lumpS);

  const monB = Math.round((baseTotals.monTotal * p.monthly[0]) / 100);
  const monS = Math.round((baseTotals.monTotal * p.monthly[1]) / 100);
  const monI = Math.max(0, baseTotals.monTotal - monB - monS);

  if (next.bank[0]) {
    next.bank[0].lump = lumpB;
    next.bank[0].monthly = monB;
  }
  if (next.sec[0]) {
    next.sec[0].lump = lumpS;
    next.sec[0].monthly = monS;
  }
  if (next.ins[0]) {
    next.ins[0].lump = lumpI;
    next.ins[0].monthly = monI;
  }
  return next;
}

export default function PortfolioConsultingPage() {
  const [monthlyIncome, setMonthlyIncome] = useState<number>(500);
  const [assets, setAssets] = useState<PortfolioAssets>(() => cloneAssets(SAMPLE_ASSETS));

  const [activePreset, setActivePreset] = useState<PresetKey | null>("balance");
  const [afterAssets, setAfterAssets] = useState<PortfolioAssets>(() =>
    buildPresetAssets(calcTotals(SAMPLE_ASSETS), "balance")
  );

  const [toastMsg, setToastMsg] = useState<string>("");
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(""), 2400);
  };

  // Before / After 합계
  const totals = useMemo(() => calcTotals(assets), [assets]);
  const afterTotals = useMemo(() => calcTotals(afterAssets), [afterAssets]);

  const incomeRatioText =
    monthlyIncome > 0 ? ` (${Math.round((totals.monTotal / monthlyIncome) * 100)}%)` : "";

  // STEP 01 핸들러
  const handleUpdateItem = (
    sector: SectorKey,
    idx: number,
    field: "name" | "lump" | "monthly",
    value: string | number
  ) => {
    setAssets((prev) => ({
      ...prev,
      [sector]: prev[sector].map((item, i) => (i === idx ? { ...item, [field]: value } : item)),
    }));
  };

  const handleAddItem = (sector: SectorKey) => {
    setAssets((prev) => ({
      ...prev,
      [sector]: [
        ...prev[sector],
        { id: `${sector}_${Date.now()}`, name: "신규 상품", lump: 0, monthly: 0, custom: true },
      ],
    }));
  };

  const handleRemoveItem = (sector: SectorKey, idx: number) => {
    setAssets((prev) => ({
      ...prev,
      [sector]: prev[sector].filter((_, i) => i !== idx),
    }));
  };

  // STEP 03 핸들러 (상품별 금액 직접 입력)
  const handleUpdateAfterItem = (
    sector: SectorKey,
    idx: number,
    field: "name" | "lump" | "monthly",
    value: string | number
  ) => {
    setActivePreset(null);
    setAfterAssets((prev) => ({
      ...prev,
      [sector]: prev[sector].map((item, i) => (i === idx ? { ...item, [field]: value } : item)),
    }));
  };

  const handleAddAfterItem = (sector: SectorKey) => {
    setActivePreset(null);
    setAfterAssets((prev) => ({
      ...prev,
      [sector]: [
        ...prev[sector],
        { id: `after_${sector}_${Date.now()}`, name: "제안 상품", lump: 0, monthly: 0, custom: true },
      ],
    }));
  };

  const handleRemoveAfterItem = (sector: SectorKey, idx: number) => {
    setActivePreset(null);
    setAfterAssets((prev) => ({
      ...prev,
      [sector]: prev[sector].filter((_, i) => i !== idx),
    }));
  };

  const handleCopyFromCurrent = () => {
    setActivePreset(null);
    setAfterAssets(cloneAssets(assets));
    showToast("STEP 01의 현재 자산 구성을 그대로 불러왔습니다.");
  };

  // 헤더 액션
  const handleLoadSample = () => {
    const sample = cloneAssets(SAMPLE_ASSETS);
    setAssets(sample);
    setMonthlyIncome(500);
    setActivePreset("balance");
    setAfterAssets(buildPresetAssets(calcTotals(sample), "balance"));
    showToast("월 소득 및 목돈·월 납입 예시 데이터를 불러왔습니다.");
  };

  const handleResetAll = () => {
    setAssets(cloneAssets(EMPTY_ASSETS));
    setAfterAssets(cloneAssets(EMPTY_ASSETS));
    setMonthlyIncome(0);
    setActivePreset(null);
    showToast("월 소득 및 모든 자산 금액을 0원으로 초기화했습니다.");
  };

  // STEP 02 & 03 프리셋 핸들러
  const handleApplyPreset = (key: PresetKey) => {
    setActivePreset(key);
    setAfterAssets(buildPresetAssets(totals, key));
    showToast(`${PRESETS[key].name} 기준으로 제안 금액을 자동 배분했습니다.`);
  };

  const handleApplyQuizPreset = (key: PresetKey) => {
    setActivePreset(key);
    showToast(`추천 성향(${PRESETS[key].name})이 STEP 03에 선택되었습니다.`);
  };

  return (
    <div className="w-full mx-auto max-w-[1320px] p-4 sm:p-6 lg:p-8 pb-20 space-y-10">
      {/* 토스트 알림 */}
      {toastMsg && (
        <div
          role="status"
          className="fixed right-5 bottom-5 z-50 bg-slate-900 text-white text-sm font-bold px-4 py-3 rounded-xl shadow-xl animate-in fade-in slide-in-from-bottom-2 duration-200"
        >
          {toastMsg}
        </div>
      )}

      {/* 상단 미니멀 화이트 헤더 */}
      <header className="bg-white border border-slate-200 rounded-2xl shadow-sm p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-slate-100">
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <h1 className="text-lg sm:text-2xl font-black text-slate-800 flex items-center gap-2">
              <PieChart className="w-6 h-6 text-blue-600 shrink-0" />
              자산 포트폴리오 컨설팅
            </h1>
            <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-500 text-xs font-bold">
              Interactive Consulting Dashboard
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleLoadSample}
              className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-bold text-slate-600 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 transition-colors"
            >
              <Database className="w-3.5 h-3.5" /> 예시 데이터
            </button>
            <button
              type="button"
              onClick={handleResetAll}
              className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-bold text-slate-600 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" /> 초기화
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
          <div className="flex items-center justify-between gap-3 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl">
            <label htmlFor="monthlyIncome" className="text-sm font-bold text-slate-600 whitespace-nowrap">
              월 소득
            </label>
            <div className="inline-flex items-center gap-1.5 tabular-nums">
              <span className="text-sm font-bold text-slate-500">월</span>
              <input
                id="monthlyIncome"
                type="number"
                min={0}
                step={10}
                value={monthlyIncome}
                onChange={(e) => setMonthlyIncome(Math.max(0, Number(e.target.value) || 0))}
                className="w-24 bg-white border border-slate-300 rounded-lg px-2 py-1 text-right text-base font-black text-slate-800 outline-none focus:border-blue-500"
              />
              <span className="text-sm font-bold text-slate-500">만원</span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 px-4 py-2.5 bg-blue-50 border border-blue-200 rounded-xl">
            <span className="text-sm font-bold text-blue-800 whitespace-nowrap">
              현재 보유 목돈
            </span>
            <span className="text-lg sm:text-xl font-black text-blue-600 tabular-nums whitespace-nowrap">
              {fmtKrLong(totals.lumpTotal)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 px-4 py-2.5 bg-emerald-50 border border-emerald-200 rounded-xl">
            <span className="text-sm font-bold text-emerald-800 whitespace-nowrap">
              현재 월 저축액
            </span>
            <span className="text-lg sm:text-xl font-black text-emerald-600 tabular-nums whitespace-nowrap">
              월 {fmtNum(totals.monTotal)}만원{incomeRatioText}
            </span>
          </div>
        </div>
      </header>

      {/* STEP 01 */}
      <Step1CurrentAssets
        assets={assets}
        totals={totals}
        onUpdateItem={handleUpdateItem}
        onAddItem={handleAddItem}
        onRemoveItem={handleRemoveItem}
      />

      {/* STEP 02 */}
      <Step2EducationAndQuiz
        onApplyQuizPreset={handleApplyQuizPreset}
        onShowToast={showToast}
      />

      {/* STEP 03 */}
      <Step3ProposalPlan
        beforeTotals={totals}
        afterAssets={afterAssets}
        afterTotals={afterTotals}
        activePreset={activePreset}
        onApplyPreset={handleApplyPreset}
        onCopyFromCurrent={handleCopyFromCurrent}
        onUpdateAfterItem={handleUpdateAfterItem}
        onAddAfterItem={handleAddAfterItem}
        onRemoveAfterItem={handleRemoveAfterItem}
      />
    </div>
  );
}