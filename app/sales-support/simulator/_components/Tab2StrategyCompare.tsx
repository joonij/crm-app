"use client";

import { useState, useMemo } from "react";
import { fmtKRW, fmtSigned } from "../constants";

interface Tab2Props {
  onShowToast: (msg: string, type?: "info" | "ok" | "warn") => void;
}

type InvTaxType = "free" | "general" | "us";

export default function Tab2StrategyCompare({ onShowToast }: Tab2Props) {
  const [monthlyMan, setMonthlyMan] = useState(50);
  const [payYears, setPayYears] = useState(5);
  const [compareYears, setCompareYears] = useState(20);

  // 전략 A: 적금 -> 예금
  const [savRate, setSavRate] = useState(4.0);
  const [depRate, setDepRate] = useState(3.5);
  const [bankTax, setBankTax] = useState(true);

  // 전략 B: 단기납 보험
  const [r10, setR10] = useState(140);
  const [postRate, setPostRate] = useState(3.0);
  const [insTaxFree, setInsTaxFree] = useState(true);

  // 전략 C: 적립식 투자 -> 거치
  const [invRate, setInvRate] = useState(7.0);
  const [invTax, setInvTax] = useState<InvTaxType>("free");

  const applyPreset = (type: "conservative" | "standard" | "bull" | "stress") => {
    const map = {
      conservative: [2.5, 2.2, 130, 2.5, 4.0],
      standard: [4.0, 3.5, 140, 3.0, 7.0],
      bull: [4.5, 4.0, 140, 3.0, 11.0],
      stress: [3.5, 3.2, 140, 3.0, -2.0],
    }[type];
    setSavRate(map[0]);
    setDepRate(map[1]);
    setR10(map[2]);
    setPostRate(map[3]);
    setInvRate(map[4]);
    onShowToast("시나리오 프리셋이 적용되었습니다.");
  };

  const rows = useMemo(() => {
    const monthly = Math.max(1, monthlyMan) * 10_000;
    const bTaxMult = bankTax ? 1 - 0.154 : 1;
    const mInv = Math.pow(1 + invRate / 100, 1 / 12) - 1;

    let bankPool = 0;
    let invPre = 0;
    const result: { y: number; prin: number; s1: number; s2: number; s3: number }[] = [];

    for (let y = 1; y <= compareYears; y++) {
      const prin = monthly * 12 * Math.min(y, payYears);

      // 전략 A: 기존 예치금 복리 + (납입기간 중) 1년 만기 적금 원리금 합산
      bankPool = bankPool * (1 + (depRate / 100) * bTaxMult);
      if (y <= payYears) {
        const yearSavPrin = monthly * 12;
        const yearSavInterest = yearSavPrin * (savRate / 100) * 0.5417 * bTaxMult;
        bankPool += yearSavPrin + yearSavInterest;
      }

      // 전략 B: 단기납 보험
      let rate = 1;
      const r10Ratio = r10 / 100;
      if (y < payYears) {
        rate = 0.5;
      } else if (y < 7) {
        rate = payYears < 7 ? 0.85 + 0.15 * ((y - payYears) / (7 - payYears)) : 0.85;
      } else if (y < 10) {
        rate = 1.0 + (r10Ratio - 1.0) * ((y - 7) / 3);
      } else if (y === 10) {
        rate = r10Ratio;
      } else {
        rate = r10Ratio * Math.pow(1 + postRate / 100, y - 10);
      }
      let insVal = prin * rate;
      if (insVal > prin && (!insTaxFree || y < 10)) {
        insVal = prin + (insVal - prin) * (1 - 0.154);
      }

      // 전략 C: 적립식 투자 -> 거치
      for (let m = 0; m < 12; m++) {
        if (y <= payYears) invPre += monthly;
        invPre *= 1 + mInv;
      }
      let invVal = invPre;
      const gain = invPre - prin;
      if (gain > 0) {
        if (invTax === "general") invVal = invPre - gain * 0.154;
        else if (invTax === "us") invVal = invPre - Math.max(0, gain - 2_500_000) * 0.22;
      }

      result.push({ y, prin, s1: bankPool, s2: insVal, s3: invVal });
    }
    return result;
  }, [monthlyMan, payYears, compareYears, savRate, depRate, bankTax, r10, postRate, insTaxFree, invRate, invTax]);

  const milestones = useMemo(() => {
    const set = new Set([1, 3, 5, 7, 10, 15, 20, 30, compareYears].filter((v) => v <= compareYears));
    return Array.from(set).sort((a, b) => a - b);
  }, [compareYears]);

  // SVG 차트 좌표 계산
  const chartW = 680;
  const chartH = 260;
  const padL = 62;
  const padR = 20;
  const padT = 18;
  const padB = 30;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const maxVal = Math.max(
    1,
    ...rows.flatMap((d) => [d.prin, d.s1, d.s2, d.s3])
  );
  const toX = (i: number) =>
    padL + (rows.length > 1 ? (i / (rows.length - 1)) * plotW : plotW);
  const toY = (v: number) => padT + plotH - (Math.max(0, v) / maxVal) * plotH;

  const makePath = (getter: (d: (typeof rows)[number]) => number) =>
    rows.map((d, i) => `${i === 0 ? "M" : "L"}${toX(i).toFixed(1)},${toY(getter(d)).toFixed(1)}`).join(" ");

  return (
    <div className="space-y-5 tabular-nums">
      {/* 상단 프리셋 바 */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
            5년 납입 + 거치 전략 커스텀 비교표
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            전략 A(적금→예금 풍차) vs 전략 B(단기납 보험) vs 전략 C(적립식 투자→거치)
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" onClick={() => applyPreset("conservative")} className="cursor-pointer px-3 py-1.5 text-xs font-bold rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700">
            보수적
          </button>
          <button type="button" onClick={() => applyPreset("standard")} className="cursor-pointer px-3 py-1.5 text-xs font-bold rounded-lg bg-blue-600 hover:bg-blue-700 text-white">
            표준
          </button>
          <button type="button" onClick={() => applyPreset("bull")} className="cursor-pointer px-3 py-1.5 text-xs font-bold rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200">
            상승장
          </button>
          <button type="button" onClick={() => applyPreset("stress")} className="cursor-pointer px-3 py-1.5 text-xs font-bold rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200">
            하락장 스트레스
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* 좌측 설정 패널 */}
        <div className="lg:col-span-4 space-y-4">
          {/* 공통 설정 */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3.5">
            <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wide">공통 설정</h3>
            <div>
              <div className="flex justify-between items-center text-xs mb-1">
                <span className="text-slate-600 font-semibold">월 납입액 (만원)</span>
                <input
                  type="number"
                  min={10}
                  max={500}
                  step={10}
                  value={monthlyMan}
                  onChange={(e) => setMonthlyMan(Math.max(10, Number(e.target.value) || 10))}
                  className="w-20 px-2 py-1 text-right font-black text-blue-700 border border-slate-200 rounded-lg"
                />
              </div>
              <input type="range" min={10} max={300} step={10} value={Math.min(300, monthlyMan)} onChange={(e) => setMonthlyMan(Number(e.target.value))} className="w-full accent-blue-600" />
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-600 font-semibold">납입 기간</span>
                <span className="font-black text-blue-700">{payYears}년</span>
              </div>
              <input type="range" min={3} max={10} step={1} value={payYears} onChange={(e) => setPayYears(Number(e.target.value))} className="w-full accent-blue-600" />
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-600 font-semibold">총 거치/비교 기간</span>
                <span className="font-black text-blue-700">{compareYears}년</span>
              </div>
              <input type="range" min={10} max={30} step={1} value={compareYears} onChange={(e) => setCompareYears(Number(e.target.value))} className="w-full accent-blue-600 mb-2" />
              <div className="grid grid-cols-4 gap-1.5">
                {[10, 15, 20, 30].map((yr) => (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => setCompareYears(yr)}
                    className={`cursor-pointer py-1.5 rounded-lg text-xs font-bold transition-colors ${
                      compareYears === yr ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {yr}년
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 전략 A */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
            <h3 className="text-xs font-extrabold text-sky-700 flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-sky-500" />
              전략 A. 적금 → 목돈 예금 풍차돌리기
            </h3>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-600">적금 연금리</span>
                <strong className="text-sky-700">{savRate.toFixed(1)}%</strong>
              </div>
              <input type="range" min={1.0} max={8.0} step={0.1} value={savRate} onChange={(e) => setSavRate(Number(e.target.value))} className="w-full accent-sky-600" />
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-600">예금 재예치 연금리</span>
                <strong className="text-sky-700">{depRate.toFixed(1)}%</strong>
              </div>
              <input type="range" min={1.0} max={8.0} step={0.1} value={depRate} onChange={(e) => setDepRate(Number(e.target.value))} className="w-full accent-sky-600" />
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input type="checkbox" checked={bankTax} onChange={(e) => setBankTax(e.target.checked)} className="accent-sky-600" />
              이자소득세 15.4% 적용
            </label>
          </div>

          {/* 전략 B */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
            <h3 className="text-xs font-extrabold text-indigo-700 flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" />
              전략 B. 단기납 보험 (납입 후 거치)
            </h3>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-600">10년차 환급률</span>
                <strong className="text-indigo-700">{r10}%</strong>
              </div>
              <input type="range" min={110} max={150} step={1} value={r10} onChange={(e) => setR10(Number(e.target.value))} className="w-full accent-indigo-600" />
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-600">10년 이후 연 이율</span>
                <strong className="text-indigo-700">{postRate.toFixed(1)}%</strong>
              </div>
              <input type="range" min={0.5} max={5.0} step={0.1} value={postRate} onChange={(e) => setPostRate(Number(e.target.value))} className="w-full accent-indigo-600" />
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input type="checkbox" checked={insTaxFree} onChange={(e) => setInsTaxFree(e.target.checked)} className="accent-indigo-600" />
              비과세 요건 충족 (10년 유지 시 세금 0원)
            </label>
          </div>

          {/* 전략 C */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
            <h3 className="text-xs font-extrabold text-emerald-700 flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              전략 C. 적립식 투자 → 거치
            </h3>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-600">연평균 기대수익률</span>
                <strong className="text-emerald-700">{invRate.toFixed(1)}%</strong>
              </div>
              <input type="range" min={-5.0} max={15.0} step={0.5} value={invRate} onChange={(e) => setInvRate(Number(e.target.value))} className="w-full accent-emerald-600" />
            </div>
            <select
              value={invTax}
              onChange={(e) => setInvTax(e.target.value as InvTaxType)}
              className="w-full px-3 py-2 text-xs font-bold bg-slate-50 border border-slate-200 rounded-lg outline-none"
            >
              <option value="free">국내주식 / ISA 비과세 (0%)</option>
              <option value="general">배당/일반 금융소득세 (15.4%)</option>
              <option value="us">해외주식 양도세 (22%, 연 250만 공제)</option>
            </select>
          </div>
        </div>

        {/* 우측 SVG 차트 & 비교표 */}
        <div className="lg:col-span-8 space-y-5">
          {/* 순수 SVG 라인 차트 */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                  연도별 세후 예상 수령액 추이
                </h3>
                <p className="text-xs text-slate-500">
                  동일 원금 납입 기준 3가지 전략의 시간 경과별 세후 자산 변화
                </p>
              </div>
              <div className="flex flex-wrap gap-3 text-xs font-bold text-slate-600">
                <span className="inline-flex items-center gap-1.5"><i className="w-3 h-0.5 bg-slate-400 inline-block" />원금</span>
                <span className="inline-flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-full bg-sky-500 inline-block" />전략 A</span>
                <span className="inline-flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-full bg-indigo-600 inline-block" />전략 B</span>
                <span className="inline-flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />전략 C</span>
              </div>
            </div>

            <div className="w-full overflow-x-auto">
              <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full h-auto min-w-[480px]">
                {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                  const yPos = padT + plotH * (1 - t);
                  const valMan = Math.round((maxVal * t) / 10_000);
                  return (
                    <g key={t}>
                      <line x1={padL} y1={yPos} x2={chartW - padR} y2={yPos} stroke="#e2e8f0" strokeWidth="1" />
                      <text x={padL - 8} y={yPos + 4} textAnchor="end" fontSize="10" fill="#64748b">
                        {valMan.toLocaleString()}만
                      </text>
                    </g>
                  );
                })}

                <path d={makePath((d) => d.prin)} fill="none" stroke="#94a3b8" strokeWidth="1.8" strokeDasharray="5 4" />
                <path d={makePath((d) => d.s1)} fill="none" stroke="#0ea5e9" strokeWidth="2.5" />
                <path d={makePath((d) => d.s2)} fill="none" stroke="#4f46e5" strokeWidth="2.5" />
                <path d={makePath((d) => d.s3)} fill="none" stroke="#10b981" strokeWidth="2.5" />

                {rows
                  .filter((d) => d.y === 1 || d.y % 5 === 0 || d.y === compareYears)
                  .map((d) => {
                    const idx = d.y - 1;
                    return (
                      <text key={d.y} x={toX(idx)} y={chartH - 8} textAnchor="middle" fontSize="10" fill="#64748b">
                        {d.y}년
                      </text>
                    );
                  })}
              </svg>
            </div>
          </div>

          {/* 시점별 상세 비교표 */}
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                주요 시점별 상세 비교표 (세후 기준)
              </h3>
              <span className="text-xs text-slate-400">시점별 1위 하이라이트</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left border-collapse text-xs sm:text-sm">
                <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200 text-xs">
                  <tr>
                    <th className="py-3 px-4">시점</th>
                    <th className="py-3 px-4 text-right">누적 원금</th>
                    <th className="py-3 px-4 text-right text-sky-700">전략 A (적금→예금)</th>
                    <th className="py-3 px-4 text-right text-indigo-700">전략 B (단기납 보험)</th>
                    <th className="py-3 px-4 text-right text-emerald-700">전략 C (적립식 투자)</th>
                    <th className="py-3 px-4 text-center">시점별 1위</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {milestones.map((y) => {
                    const d = rows[y - 1];
                    const max = Math.max(d.s1, d.s2, d.s3);
                    const win =
                      max === d.s1
                        ? { label: "전략 A", cls: "bg-sky-100 text-sky-800" }
                        : max === d.s2
                        ? { label: "전략 B", cls: "bg-indigo-100 text-indigo-800" }
                        : { label: "전략 C", cls: "bg-emerald-100 text-emerald-800" };

                    const renderCell = (val: number, isWin: boolean) => {
                      const diff = val - d.prin;
                      const pct = d.prin > 0 ? (diff / d.prin) * 100 : 0;
                      return (
                        <td className={`py-2.5 px-4 text-right ${isWin ? "bg-blue-50/50" : ""}`}>
                          <div className="font-extrabold text-slate-900">{fmtKRW(val)}</div>
                          <div className={`text-[11px] font-semibold ${diff >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                            {fmtSigned(diff)} ({pct >= 0 ? "+" : ""}{pct.toFixed(1)}%)
                          </div>
                        </td>
                      );
                    };

                    return (
                      <tr key={y} className="hover:bg-slate-50">
                        <td className="py-2.5 px-4 font-bold text-slate-900">
                          {y}년차{y === payYears ? " (완납)" : ""}
                        </td>
                        <td className="py-2.5 px-4 text-right text-slate-600">{fmtKRW(d.prin)}</td>
                        {renderCell(d.s1, max === d.s1)}
                        {renderCell(d.s2, max === d.s2)}
                        {renderCell(d.s3, max === d.s3)}
                        <td className="py-2.5 px-4 text-center">
                          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${win.cls}`}>
                            {win.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}