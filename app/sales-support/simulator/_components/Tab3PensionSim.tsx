"use client";

import { useState, useMemo } from "react";
import { PiggyBank, ShieldCheck, Calculator, Sparkles } from "lucide-react";
import { fmtKRW } from "../constants";

interface Tab3Props {
  onShowToast: (msg: string, type?: "info" | "ok" | "warn") => void;
}

type PensionTaxType = "taxfree" | "deduction";

export default function Tab3PensionSim({ onShowToast }: Tab3Props) {
  const [currentAge, setCurrentAge] = useState(35);
  const [payYears, setPayYears] = useState(10);
  const [retireAge, setRetireAge] = useState(65);
  const [endAge, setEndAge] = useState(100);

  const [monthlyMan, setMonthlyMan] = useState(50);
  const [accumRate, setAccumRate] = useState(4.5); // 납입·거치기 연복리
  const [payoutRate, setPayoutRate] = useState(3.0); // 수령기 운용 이율
  const [taxType, setTaxType] = useState<PensionTaxType>("taxfree");

  const [nationalPensionMan, setNationalPensionMan] = useState(120);
  const [targetLivingMan, setTargetLivingMan] = useState(300);
  const [adjustInflation, setAdjustInflation] = useState(false);

  const calc = useMemo(() => {
    const safeRetireAge = Math.max(currentAge + payYears, retireAge);
    const safeEndAge = Math.max(safeRetireAge + 10, endAge);
    const deferYears = Math.max(0, safeRetireAge - (currentAge + payYears));
    const payoutYears = safeEndAge - safeRetireAge;

    const monthly = monthlyMan * 10_000;
    const totalPrincipal = monthly * 12 * payYears;
    const mRate = accumRate / 100 / 12;

    // 1) 납입기 + 거치기 연도별 적립금 추이
    let balance = 0;
    const timeline: { age: number; bal: number; phase: "pay" | "defer" | "payout" }[] = [
      { age: currentAge, bal: 0, phase: "pay" },
    ];

    for (let y = 1; y <= payYears; y++) {
      for (let m = 0; m < 12; m++) {
        balance = (balance + monthly) * (1 + mRate);
      }
      timeline.push({ age: currentAge + y, bal: balance, phase: "pay" });
    }

    for (let y = 1; y <= deferYears; y++) {
      balance = balance * Math.pow(1 + mRate, 12);
      timeline.push({ age: currentAge + payYears + y, bal: balance, phase: "defer" });
    }

    const retireAccum = balance;
    const taxRate = taxType === "taxfree" ? 0 : 0.055; // 연금소득세 5.5% (만 55~69세 기준)

    // 2) 수령기 월 수령액 계산 (PMT 공식)
    const calcMonthlyPMT = (principal: number, years: number, annualRatePct: number) => {
      const n = years * 12;
      const r = annualRatePct / 100 / 12;
      if (r <= 0) return principal / n;
      return (principal * (r * Math.pow(1 + r, n))) / (Math.pow(1 + r, n) - 1);
    };

    const grossMonthly = calcMonthlyPMT(retireAccum, payoutYears, payoutRate);
    const netMonthly = grossMonthly * (1 - taxRate);

    // 20년 확정형 / 종신형(보수적 4% 인출률 예시) 비교
    const netMonthly20 = calcMonthlyPMT(retireAccum, 20, payoutRate) * (1 - taxRate);
    const netMonthlyLife = ((retireAccum * 0.042) / 12) * (1 - taxRate);

    // 3) 수령기 잔액 감소 추이
    let drawBal = retireAccum;
    const mPayRate = payoutRate / 100 / 12;
    for (let y = 1; y <= payoutYears; y++) {
      for (let m = 0; m < 12; m++) {
        drawBal = Math.max(0, drawBal * (1 + mPayRate) - grossMonthly);
      }
      timeline.push({ age: safeRetireAge + y, bal: drawBal, phase: "payout" });
    }

    // 물가상승률(연 2.5%) 현재가치 환산 계수
    const yearsToRetire = Math.max(0, safeRetireAge - currentAge);
    const inflationDivisor = adjustInflation ? Math.pow(1.025, yearsToRetire) : 1;

    const displayNetMonthly = netMonthly / inflationDivisor;
    const nationalWon = nationalPensionMan * 10_000;
    const totalMonthly = displayNetMonthly + nationalWon;
    const targetWon = targetLivingMan * 10_000;
    const achievePct = targetWon > 0 ? Math.min(150, (totalMonthly / targetWon) * 100) : 0;

    return {
      safeRetireAge,
      safeEndAge,
      deferYears,
      payoutYears,
      totalPrincipal,
      retireAccum,
      displayNetMonthly,
      netMonthly20: netMonthly20 / inflationDivisor,
      netMonthlyLife: netMonthlyLife / inflationDivisor,
      totalMonthly,
      gapWon: totalMonthly - targetWon,
      achievePct,
      timeline,
    };
  }, [
    currentAge,
    payYears,
    retireAge,
    endAge,
    monthlyMan,
    accumRate,
    payoutRate,
    taxType,
    nationalPensionMan,
    targetLivingMan,
    adjustInflation,
  ]);

  // SVG 차트 좌표
  const chartW = 680;
  const chartH = 230;
  const padL = 62;
  const padR = 20;
  const padT = 16;
  const padB = 28;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;
  const maxBal = Math.max(1, ...calc.timeline.map((t) => t.bal));

  const toX = (i: number) =>
    padL + (calc.timeline.length > 1 ? (i / (calc.timeline.length - 1)) * plotW : plotW);
  const toY = (v: number) => padT + plotH - (v / maxBal) * plotH;

  const linePath = calc.timeline
    .map((pt, i) => `${i === 0 ? "M" : "L"}${toX(i).toFixed(1)},${toY(pt.bal).toFixed(1)}`)
    .join(" ");
  const areaPath = `${linePath} L${toX(calc.timeline.length - 1).toFixed(1)},${(padT + plotH).toFixed(1)} L${padL},${(padT + plotH).toFixed(1)} Z`;

  return (
    <div className="space-y-5 tabular-nums">
      {/* 상단 핵심 KPI 4종 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <div className="text-xs font-bold text-slate-500">총 납입원금 ({payYears}년)</div>
          <div className="text-xl font-black text-slate-900 mt-1">{fmtKRW(calc.totalPrincipal)}</div>
          <div className="text-xs text-slate-400 mt-1">
            월 {monthlyMan.toLocaleString()}만 원 × {payYears * 12}회
          </div>
        </div>

        <div className="bg-indigo-50/80 border border-indigo-200 rounded-2xl p-4 shadow-sm">
          <div className="text-xs font-bold text-indigo-800">
            {calc.safeRetireAge}세 은퇴 시점 예상 적립금
          </div>
          <div className="text-xl font-black text-indigo-950 mt-1">{fmtKRW(calc.retireAccum)}</div>
          <div className="text-xs text-indigo-700 mt-1">
            거치 {calc.deferYears}년 · 원금 대비{" "}
            <strong>
              {calc.totalPrincipal > 0 ? ((calc.retireAccum / calc.totalPrincipal) * 100).toFixed(0) : 0}%
            </strong>
          </div>
        </div>

        <div className="bg-emerald-50/80 border border-emerald-200 rounded-2xl p-4 shadow-sm">
          <div className="text-xs font-bold text-emerald-800">
            개인연금 예상 월 수령액 ({taxType === "taxfree" ? "비과세" : "세후"})
          </div>
          <div className="text-xl font-black text-emerald-950 mt-1">
            월 {fmtKRW(calc.displayNetMonthly)}
          </div>
          <div className="text-xs text-emerald-700 mt-1">
            {calc.safeRetireAge}~{calc.safeEndAge}세 ({calc.payoutYears}년 수령)
          </div>
        </div>

        <div className="bg-slate-900 text-white rounded-2xl p-4 shadow-sm">
          <div className="text-xs font-bold text-slate-300">국민연금 합산 총 월 수령액</div>
          <div className="text-xl font-black text-amber-300 mt-1">
            월 {fmtKRW(calc.totalMonthly)}
          </div>
          <div className="text-xs text-slate-300 mt-1">
            목표({targetLivingMan}만) 대비{" "}
            <strong className={calc.gapWon >= 0 ? "text-emerald-400" : "text-rose-400"}>
              {calc.achievePct.toFixed(0)}% ({calc.gapWon >= 0 ? "달성" : "부족"})
            </strong>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* 좌측 입력 컨트롤 */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                <Calculator className="w-4 h-4 text-blue-600" />
                연금 설계 조건
              </h3>
              <button
                type="button"
                onClick={() => {
                  setCurrentAge(35);
                  setPayYears(10);
                  setRetireAge(65);
                  setEndAge(100);
                  setMonthlyMan(50);
                  setAccumRate(4.5);
                  setPayoutRate(3.0);
                  setNationalPensionMan(120);
                  setTargetLivingMan(300);
                  onShowToast("연금 시뮬레이션 기본값으로 초기화되었습니다.");
                }}
                className="cursor-pointer text-xs font-bold text-slate-500 hover:text-blue-600"
              >
                초기화
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">현재 나이</label>
                <input
                  type="number"
                  min={20}
                  max={65}
                  value={currentAge}
                  onChange={(e) => setCurrentAge(Math.max(20, Number(e.target.value) || 20))}
                  className="w-full px-3 py-2 text-sm font-black border border-slate-200 rounded-xl bg-slate-50"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">연금 개시 나이</label>
                <input
                  type="number"
                  min={55}
                  max={80}
                  value={retireAge}
                  onChange={(e) => setRetireAge(Math.max(55, Number(e.target.value) || 55))}
                  className="w-full px-3 py-2 text-sm font-black border border-slate-200 rounded-xl bg-slate-50"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-semibold text-slate-600">월 납입액</span>
                <strong className="text-blue-700">월 {monthlyMan.toLocaleString()}만 원</strong>
              </div>
              <input type="range" min={10} max={300} step={10} value={monthlyMan} onChange={(e) => setMonthlyMan(Number(e.target.value))} className="w-full accent-blue-600" />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-semibold text-slate-600">납입 기간</span>
                <strong className="text-blue-700">{payYears}년납</strong>
              </div>
              <input type="range" min={5} max={20} step={1} value={payYears} onChange={(e) => setPayYears(Number(e.target.value))} className="w-full accent-blue-600" />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-semibold text-slate-600">적립·거치기 예상 수익률 (연복리)</span>
                <strong className="text-indigo-700">연 {accumRate.toFixed(1)}%</strong>
              </div>
              <input type="range" min={2.0} max={9.0} step={0.1} value={accumRate} onChange={(e) => setAccumRate(Number(e.target.value))} className="w-full accent-indigo-600" />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-semibold text-slate-600">수령기 운용 수익률</span>
                <strong className="text-emerald-700">연 {payoutRate.toFixed(1)}%</strong>
              </div>
              <input type="range" min={1.0} max={6.0} step={0.1} value={payoutRate} onChange={(e) => setPayoutRate(Number(e.target.value))} className="w-full accent-emerald-600" />
            </div>

            <div>
              <span className="block text-xs font-bold text-slate-600 mb-1.5">세제 유형</span>
              <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setTaxType("taxfree")}
                  className={`cursor-pointer py-2 rounded-lg text-xs font-extrabold transition-colors ${
                    taxType === "taxfree" ? "bg-indigo-600 text-white shadow-sm" : "text-slate-600"
                  }`}
                >
                  비과세 연금 (0%)
                </button>
                <button
                  type="button"
                  onClick={() => setTaxType("deduction")}
                  className={`cursor-pointer py-2 rounded-lg text-xs font-extrabold transition-colors ${
                    taxType === "deduction" ? "bg-indigo-600 text-white shadow-sm" : "text-slate-600"
                  }`}
                >
                  연금저축 (5.5%)
                </button>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 space-y-3">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-semibold text-slate-600">국민연금 예상 월 수령액</span>
                  <strong className="text-slate-800">월 {nationalPensionMan}만 원</strong>
                </div>
                <input type="range" min={0} max={250} step={10} value={nationalPensionMan} onChange={(e) => setNationalPensionMan(Number(e.target.value))} className="w-full accent-slate-700" />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-semibold text-slate-600">목표 은퇴 월 생활비</span>
                  <strong className="text-slate-800">월 {targetLivingMan}만 원</strong>
                </div>
                <input type="range" min={150} max={600} step={10} value={targetLivingMan} onChange={(e) => setTargetLivingMan(Number(e.target.value))} className="w-full accent-slate-700" />
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={adjustInflation}
                  onChange={(e) => setAdjustInflation(e.target.checked)}
                  className="accent-blue-600"
                />
                물가상승률(연 2.5%) 반영한 현재가치로 환산
              </label>
            </div>
          </div>
        </div>

        {/* 우측 시각화 & 수령 방식 비교 */}
        <div className="lg:col-span-8 space-y-5">
          {/* 목표 생활비 달성 바 */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                목표 은퇴 생활비 대비 준비 현황
              </h3>
              <span
                className={`px-2.5 py-1 rounded-full text-xs font-extrabold ${
                  calc.gapWon >= 0
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : "bg-rose-50 text-rose-700 border border-rose-200"
                }`}
              >
                {calc.gapWon >= 0
                  ? `목표 대비 월 +${fmtKRW(calc.gapWon)} 여유`
                  : `목표 대비 월 ${fmtKRW(Math.abs(calc.gapWon))} 부족`}
              </span>
            </div>

            <div className="w-full h-5 rounded-full bg-slate-100 overflow-hidden flex">
              <div
                style={{
                  width: `${Math.min(100, ((nationalPensionMan * 10_000) / (targetLivingMan * 10_000)) * 100)}%`,
                }}
                className="bg-blue-600 h-full transition-all duration-300"
                title="국민연금"
              />
              <div
                style={{
                  width: `${Math.min(100, (calc.displayNetMonthly / (targetLivingMan * 10_000)) * 100)}%`,
                }}
                className="bg-emerald-500 h-full transition-all duration-300"
                title="개인연금"
              />
            </div>

            <div className="flex flex-wrap justify-between gap-2 text-xs font-bold text-slate-600">
              <div className="flex items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <i className="w-2.5 h-2.5 rounded-xs bg-blue-600 inline-block" />
                  국민연금 월 {nationalPensionMan}만 원
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <i className="w-2.5 h-2.5 rounded-xs bg-emerald-500 inline-block" />
                  개인연금 월 {fmtKRW(calc.displayNetMonthly)}
                </span>
              </div>
              <span className="text-slate-900">목표 생활비: 월 {targetLivingMan}만 원</span>
            </div>
          </div>

          {/* 생애 연금 적립·인출 곡선 (SVG) */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-1.5">
                <PiggyBank className="w-4 h-4 text-indigo-600" />
                생애 연금 자산 추이 ({currentAge}세 → {calc.safeRetireAge}세 → {calc.safeEndAge}세)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                납입({payYears}년) → 거치({calc.deferYears}년) → 은퇴 후 매월 인출({calc.payoutYears}년) 시뮬레이션
              </p>
            </div>

            <div className="w-full overflow-x-auto">
              <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full h-auto min-w-[480px]">
                <defs>
                  <linearGradient id="pensionGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.28" />
                    <stop offset="100%" stopColor="#4f46e5" stopOpacity="0.02" />
                  </linearGradient>
                </defs>
                {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                  const yPos = padT + plotH * (1 - t);
                  const valMan = Math.round((maxBal * t) / 10_000);
                  return (
                    <g key={t}>
                      <line x1={padL} y1={yPos} x2={chartW - padR} y2={yPos} stroke="#e2e8f0" strokeWidth="1" />
                      <text x={padL - 8} y={yPos + 4} textAnchor="end" fontSize="10" fill="#64748b">
                        {valMan.toLocaleString()}만
                      </text>
                    </g>
                  );
                })}
                <path d={areaPath} fill="url(#pensionGrad)" />
                <path d={linePath} fill="none" stroke="#4f46e5" strokeWidth="2.5" />
                {calc.timeline
                  .filter(
                    (pt, idx) =>
                      idx === 0 ||
                      pt.age === calc.safeRetireAge ||
                      idx === calc.timeline.length - 1 ||
                      pt.age % 10 === 0
                  )
                  .map((pt) => {
                    const idx = calc.timeline.indexOf(pt);
                    return (
                      <text key={pt.age} x={toX(idx)} y={chartH - 8} textAnchor="middle" fontSize="10" fill="#64748b">
                        {pt.age}세
                      </text>
                    );
                  })}
              </svg>
            </div>
          </div>

          {/* 수령 방식별 비교 카드 3종 */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-blue-50/70 border border-blue-200 rounded-2xl p-4 space-y-1.5">
              <div className="text-xs font-extrabold text-blue-800 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" /> 100세 확정기간형 ({calc.payoutYears}년)
              </div>
              <div className="text-lg font-black text-blue-950">
                월 {fmtKRW(calc.displayNetMonthly)}
              </div>
              <p className="text-xs text-slate-600">
                {calc.safeRetireAge}세부터 {calc.safeEndAge}세까지 균등 수령
              </p>
            </div>

            <div className="bg-indigo-50/70 border border-indigo-200 rounded-2xl p-4 space-y-1.5">
              <div className="text-xs font-extrabold text-indigo-800">20년 집중 수령형</div>
              <div className="text-lg font-black text-indigo-950">
                월 {fmtKRW(calc.netMonthly20)}
              </div>
              <p className="text-xs text-slate-600">
                활동기({calc.safeRetireAge}~{calc.safeRetireAge + 20}세) 생활비 집중 확보
              </p>
            </div>

            <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4 space-y-1.5">
              <div className="text-xs font-extrabold text-emerald-800">종신연금형 (예시)</div>
              <div className="text-lg font-black text-emerald-950">
                월 {fmtKRW(calc.netMonthlyLife)}
              </div>
              <p className="text-xs text-slate-600">
                사망 시까지 평생 수령 (연 4.2% 지급률 가정)
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}