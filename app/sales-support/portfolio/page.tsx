"use client";

import { useState, useMemo, useRef } from "react";
import { RotateCcw, Database, PieChart } from "lucide-react";
import {
  EMPTY_ASSETS,
  SAMPLE_ASSETS,
  PRESETS,
  PortfolioAssets,
  PresetKey,
  RatioSet,
  SectorKey,
  cloneAssets,
  fmtKrLong,
  fmtNum,
} from "./constants";
import Step1CurrentAssets from "./_components/Step1CurrentAssets";
import Step2EducationAndQuiz from "./_components/Step2EducationAndQuiz";
import Step3ProposalPlan from "./_components/Step3ProposalPlan";

export default function PortfolioConsultingPage() {
  const [monthlyIncome, setMonthlyIncome] = useState<number>(500);
  const [assets, setAssets] = useState<PortfolioAssets>(() => cloneAssets(SAMPLE_ASSETS));

  const [activePreset, setActivePreset] = useState<PresetKey | null>("balance");
  const [afterLump, setAfterLump] = useState<RatioSet>({ bank: 20, sec: 40, ins: 40 });
  const [afterMonth, setAfterMonth] = useState<RatioSet>({ bank: 15, sec: 40, ins: 45 });

  const [monthlyBudgetSynced, setMonthlyBudgetSynced] = useState<boolean>(true);
  const [manualMonthlyBudget, setManualMonthlyBudget] = useState<number>(0);

  const [toastMsg, setToastMsg] = useState<string>("");
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(""), 2400);
  };

  // 현재 목돈·월납입 합계 계산
  const totals = useMemo(() => {
    const lumpB = assets.bank.reduce((a, x) => a + (Number(x.lump) || 0), 0);
    const lumpS = assets.sec.reduce((a, x) => a + (Number(x.lump) || 0), 0);
    const lumpI = assets.ins.reduce((a, x) => a + (Number(x.lump) || 0), 0);

    const monB = assets.bank.reduce((a, x) => a + (Number(x.monthly) || 0), 0);
    const monS = assets.sec.reduce((a, x) => a + (Number(x.monthly) || 0), 0);
    const monI = assets.ins.reduce((a, x) => a + (Number(x.monthly) || 0), 0);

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
  }, [assets]);

  const targetMonthlyBudget = monthlyBudgetSynced ? totals.monTotal : manualMonthlyBudget;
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

  // 헤더 액션
  const handleLoadSample = () => {
    setAssets(cloneAssets(SAMPLE_ASSETS));
    setMonthlyIncome(500);
    setMonthlyBudgetSynced(true);
    showToast("월 소득 및 목돈·월 납입 예시 데이터를 불러왔습니다.");
  };

  const handleResetAll = () => {
    setAssets(cloneAssets(EMPTY_ASSETS));
    setMonthlyIncome(0);
    setMonthlyBudgetSynced(true);
    showToast("월 소득 및 모든 자산 금액을 0원으로 초기화했습니다.");
  };

  // STEP 02 & 03 프리셋/비율 핸들러
  const handleApplyPreset = (key: PresetKey) => {
    const p = PRESETS[key];
    setActivePreset(key);
    setAfterLump({ bank: p.lump[0], sec: p.lump[1], ins: p.lump[2] });
    setAfterMonth({ bank: p.monthly[0], sec: p.monthly[1], ins: p.monthly[2] });
  };

  const handleApplyQuizPreset = (key: PresetKey) => {
    handleApplyPreset(key);
    document.getElementById("step03")?.scrollIntoView({ behavior: "smooth" });
    showToast(`${PRESETS[key].name} 맞춤 목돈·월납입 포트폴리오가 적용되었습니다!`);
  };

  const handleChangeLumpRatio = (sector: SectorKey, val: number) => {
    const clamped = Math.max(0, Math.min(100, val));
    setActivePreset(null);
    setAfterLump((prev) => ({ ...prev, [sector]: clamped }));
  };

  const handleChangeMonthRatio = (sector: SectorKey, val: number) => {
    const clamped = Math.max(0, Math.min(100, val));
    setActivePreset(null);
    setAfterMonth((prev) => ({ ...prev, [sector]: clamped }));
  };

  const handleNormalizeLump = () => {
    const sum = afterLump.bank + afterLump.sec + afterLump.ins;
    if (sum <= 0) {
      setAfterLump({ bank: 20, sec: 40, ins: 40 });
    } else {
      const nb = Math.round((afterLump.bank / sum) * 100);
      const ns = Math.round((afterLump.sec / sum) * 100);
      setAfterLump({ bank: nb, sec: ns, ins: Math.max(0, 100 - nb - ns) });
    }
    showToast("목돈 제안 비중 합계를 100%로 자동 맞춤했습니다.");
  };

  const handleNormalizeMonth = () => {
    const sum = afterMonth.bank + afterMonth.sec + afterMonth.ins;
    if (sum <= 0) {
      setAfterMonth({ bank: 15, sec: 40, ins: 45 });
    } else {
      const nb = Math.round((afterMonth.bank / sum) * 100);
      const ns = Math.round((afterMonth.sec / sum) * 100);
      setAfterMonth({ bank: nb, sec: ns, ins: Math.max(0, 100 - nb - ns) });
    }
    showToast("월 납입 제안 비중 합계를 100%로 자동 맞춤했습니다.");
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
        totals={totals}
        activePreset={activePreset}
        afterLump={afterLump}
        afterMonth={afterMonth}
        targetMonthlyBudget={targetMonthlyBudget}
        onApplyPreset={handleApplyPreset}
        onChangeLumpRatio={handleChangeLumpRatio}
        onChangeMonthRatio={handleChangeMonthRatio}
        onNormalizeLump={handleNormalizeLump}
        onNormalizeMonth={handleNormalizeMonth}
        onChangeTargetMonthlyBudget={(val) => {
          setMonthlyBudgetSynced(false);
          setManualMonthlyBudget(val);
        }}
        onSyncMonthlyBudget={() => {
          setMonthlyBudgetSynced(true);
          showToast("제안 월 총액을 현재 월 납입 합계와 동기화했습니다.");
        }}
      />
    </div>
  );
}