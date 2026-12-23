"use client";

const CIRC = 2 * Math.PI * 46; // 289.0265

interface DonutChartProps {
  bank: number;
  sec: number;
  ins: number;
  centerLabel: string;
  centerKpi: string;
  centerSub: string;
  labelColorClass?: string;
  subColorClass?: string;
}

export default function DonutChart({
  bank,
  sec,
  ins,
  centerLabel,
  centerKpi,
  centerSub,
  labelColorClass = "text-slate-500",
  subColorClass = "text-slate-600",
}: DonutChartProps) {
  const b = Math.max(0, Number(bank) || 0);
  const s = Math.max(0, Number(sec) || 0);
  const i = Math.max(0, Number(ins) || 0);
  const sum = b + s + i;

  const lenB = sum > 0 ? (b / sum) * CIRC : 0;
  const lenS = sum > 0 ? (s / sum) * CIRC : 0;
  const lenI = sum > 0 ? (i / sum) * CIRC : 0;

  return (
    <div className="relative w-[190px] h-[190px] mx-auto shrink-0">
      <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90 block">
        <circle cx="60" cy="60" r="46" fill="none" stroke="#e2e8f0" strokeWidth="15" />
        <circle
          cx="60"
          cy="60"
          r="46"
          fill="none"
          stroke="#2563eb"
          strokeWidth="15"
          strokeDasharray={`${lenB.toFixed(2)} ${CIRC.toFixed(2)}`}
          strokeDashoffset="0"
          className="transition-all duration-300"
        />
        <circle
          cx="60"
          cy="60"
          r="46"
          fill="none"
          stroke="#059669"
          strokeWidth="15"
          strokeDasharray={`${lenS.toFixed(2)} ${CIRC.toFixed(2)}`}
          strokeDashoffset={(-lenB).toFixed(2)}
          className="transition-all duration-300"
        />
        <circle
          cx="60"
          cy="60"
          r="46"
          fill="none"
          stroke="#d97706"
          strokeWidth="15"
          strokeDasharray={`${lenI.toFixed(2)} ${CIRC.toFixed(2)}`}
          strokeDashoffset={(-(lenB + lenS)).toFixed(2)}
          className="transition-all duration-300"
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-3 pointer-events-none">
        <span className={`text-xs font-bold ${labelColorClass}`}>{centerLabel}</span>
        <span className="text-xl font-black text-slate-800 leading-tight mt-0.5 tabular-nums">
          {centerKpi}
        </span>
        <span className={`text-xs font-bold mt-0.5 tabular-nums ${subColorClass}`}>
          {centerSub}
        </span>
      </div>
    </div>
  );
}