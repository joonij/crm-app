"use client";

import { useState, useMemo } from "react";
import {
  ChevronRight,
  ChevronLeft,
  FastForward,
  FileText,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  X,
  Wallet,
  Coins,
  Newspaper,
  SlidersHorizontal,
  Table2,
  CheckCircle2,
} from "lucide-react";
import {
  ContractItem,
  ContractType,
  GroupBKey,
  ReportSnapshot,
  SimState,
} from "../types";
import {
  ANN_PAY_OPTIONS,
  EVENTS,
  INITIAL_ISSUE,
  KR_STOCK_TAX,
  MONTHLY_LIMIT,
  US_DEDUCTION_YEAR,
  createInitialSimState,
  fmtKRW,
  fmtPct,
  fmtShortYM,
  fmtSigned,
  fmtYM,
} from "../constants";
import ReportModal from "./ReportModal";

interface Tab1Props {
  onShowToast: (msg: string, type?: "info" | "ok" | "warn") => void;
}

type WizardStep = 1 | 2 | 3;

function getContractMaxMonths(c: ContractItem): number {
  if (c.type === "sav") return 12;
  if (c.type === "life") return 60;
  return c.payMonths || (c.payYears || 10) * 12;
}

function getContractValues(c: ContractItem): { refund: number; accum: number } {
  if (
    c.status === "matured" ||
    c.status === "surrendered" ||
    c.status === "final_settled" ||
    c.status === "pension_finalized"
  ) {
    return { refund: c.finalVal, accum: c.finalVal };
  }
  if (c.paid <= 0) return { refund: 0, accum: 0 };

  if (c.type === "sav") {
    const gross = c.paid * 0.005 * (c.elapsedMonths / 12) * 0.54;
    const net = gross * (1 - 0.154);
    return { refund: c.paid + net, accum: c.paid + net };
  }
  if (c.type === "life") {
    let val = c.paid;
    if (c.elapsedMonths < 60) {
      val = c.paid * 0.5;
    } else if (c.elapsedMonths <= 84) {
      const frac = (c.elapsedMonths - 60) / 24;
      val = c.paid * (0.85 + 0.15 * frac);
    } else if (c.elapsedMonths <= 120) {
      const frac = (c.elapsedMonths - 84) / 36;
      val = c.paid * (1.0 + 0.4 * frac);
    } else {
      const yrsAfter10 = (c.elapsedMonths - 120) / 12;
      val = c.paid * 1.4 * Math.pow(1 + c.rate / 100, yrsAfter10);
    }
    return { refund: val, accum: val };
  }
  const maxM = getContractMaxMonths(c);
  if (c.elapsedMonths < maxM) {
    return { refund: c.paid * 0.05, accum: c.paid };
  }
  const yrsAfter = (c.elapsedMonths - maxM) / 12;
  const val = c.paid * Math.pow(1 + c.rate / 100, yrsAfter);
  return { refund: val, accum: val };
}

function computeStats(S: SimState) {
  let activeSavVal = 0;
  let activeLifeVal = 0;
  let activeAnnSurr = 0;
  let activeAnnAcc = 0;
  let contractTax = 0;

  S.contracts.forEach((c) => {
    contractTax += c.taxPaid;
    if (c.status === "pension_finalized") {
      activeAnnSurr += c.finalVal;
      activeAnnAcc += c.finalVal;
      return;
    }
    if (c.status !== "active") return;
    const v = getContractValues(c);
    if (c.type === "sav") activeSavVal += v.refund;
    else if (c.type === "life") activeLifeVal += v.refund;
    else {
      activeAnnSurr += v.refund;
      activeAnnAcc += v.accum;
    }
  });

  const confirmedTotal =
    S.cash + S.dep.bal + activeSavVal + activeLifeVal + activeAnnSurr;
  const confirmedWithAnnAcc =
    S.cash + S.dep.bal + activeSavVal + activeLifeVal + activeAnnAcc;
  const stockTotal = S.kr.bal + S.us.bal;
  const stockPrin = S.kr.prin + S.us.prin;
  const stockUnrealized = stockTotal - stockPrin;
  const totalTax = contractTax + S.dep.tax + S.kr.tax + S.us.tax;

  return {
    activeSavVal,
    activeLifeVal,
    activeAnnSurr,
    activeAnnAcc,
    confirmedTotal,
    confirmedWithAnnAcc,
    stockTotal,
    stockPrin,
    stockUnrealized,
    totalTax,
  };
}

function buildSnapshot(S: SimState, cashOverride: number | null = null): ReportSnapshot {
  const st = computeStats(S);
  const krEstTax = S.kr.bal * KR_STOCK_TAX;
  const krNetLiq = S.kr.bal - krEstTax;
  const usUnrealGain = Math.max(0, S.us.bal - S.us.prin);
  const usEstTax = Math.max(0, usUnrealGain - S.usDedLeft) * 0.22;
  const usNetLiq = S.us.bal - usEstTax;

  const totalRetireAsset = st.confirmedWithAnnAcc + krNetLiq + usNetLiq;
  const totalTaxAll = st.totalTax + krEstTax + usEstTax;

  const savAll = S.contracts.filter((c) => c.type === "sav");
  let savPrin = 0, savVal = 0, savMidNet = 0, savTax = 0;
  savAll.forEach((c) => {
    savPrin += c.paid;
    savTax += c.taxPaid;
    if (c.status === "matured" || c.status === "surrendered") savMidNet += c.finalVal;
    if (c.status === "active") {
      savVal += getContractValues(c).refund;
      if (c.paid > 0) savTax += c.paid * 0.005 * (c.elapsedMonths / 12) * 0.54 * 0.154;
    }
  });

  const lifeAll = S.contracts.filter((c) => c.type === "life");
  let lifePrin = 0, lifeVal = 0, lifeMidNet = 0;
  lifeAll.forEach((c) => {
    lifePrin += c.paid;
    if (c.status === "surrendered") lifeMidNet += c.finalVal;
    if (c.status === "active") lifeVal += getContractValues(c).refund;
  });

  const annAll = S.contracts.filter((c) => c.type === "ann");
  let annPrin = 0, annVal = 0, annMidNet = 0;
  annAll.forEach((c) => {
    annPrin += c.paid;
    if (c.status === "surrendered") annMidNet += c.finalVal;
    if (c.status === "active" || c.status === "pension_finalized") {
      annVal += getContractValues(c).accum;
    }
  });

  const cashVal = cashOverride !== null ? cashOverride : S.cash;

  return {
    rows: [
      { key: "sav", name: "적금", badge: "세후 정산", badgeCls: "bg-emerald-50 text-emerald-700 border-emerald-200", prin: savPrin, val: savVal, midSellNet: savMidNet, tax: savTax },
      { key: "dep", name: "예금", badge: "세후 정산", badgeCls: "bg-sky-50 text-sky-700 border-sky-200", prin: S.dep.totalBuy, val: S.dep.bal, midSellNet: S.dep.midSellNet, tax: S.dep.tax },
      { key: "kr", name: "한국주가", badge: "세후 청산", badgeCls: "bg-amber-50 text-amber-800 border-amber-200", prin: S.kr.totalBuy, val: krNetLiq, midSellNet: S.kr.midSellNet, tax: S.kr.tax + krEstTax, isStock: true },
      { key: "us", name: "미국주가", badge: "세후 청산", badgeCls: "bg-slate-100 text-slate-700 border-slate-200", prin: S.us.totalBuy, val: usNetLiq, midSellNet: S.us.midSellNet, tax: S.us.tax + usEstTax, isStock: true },
      { key: "life", name: "단기납 보험", badge: "환급금", badgeCls: "bg-indigo-50 text-indigo-700 border-indigo-200", prin: lifePrin, val: lifeVal, midSellNet: lifeMidNet, tax: 0 },
      { key: "ann", name: "연금보험", badge: "연금적립액", badgeCls: "bg-violet-50 text-violet-700 border-violet-200", prin: annPrin, val: annVal, midSellNet: annMidNet, tax: 0, isPension: true },
      { key: "cash", name: "보유 현금", badge: "현금잔액", badgeCls: "bg-slate-100 text-slate-600 border-slate-200", prin: cashVal, val: cashVal, midSellNet: 0, tax: 0, isCash: true },
    ],
    totalPrincipal: S.injected,
    totalRetireAsset,
    totalTaxAll,
    pensionAccumTotal: annVal,
    isComplete: S.idx >= EVENTS.length,
  };
}

function stepSingleEvent(prev: SimState): SimState {
  if (prev.idx >= EVENTS.length) return prev;
  const next: SimState = structuredClone(prev);
  const ev = EVENTS[next.idx];

  if (ev.y !== next.usDedYear) {
    next.usDedYear = ev.y;
    next.usDedLeft = US_DEDUCTION_YEAR;
  }

  const deltaMonths =
    next.idx === 0
      ? (ev.y - next.curY) * 12 + (ev.m - next.curM) + 1
      : Math.max(1, (ev.y - next.curY) * 12 + (ev.m - next.curM));

  if (next.dep.bal > 0) {
    const depGross = next.dep.bal * (Math.pow(1 + ev.dep / 100, deltaMonths / 12) - 1);
    const depTax = depGross * 0.154;
    const depNet = depGross - depTax;
    next.dep.bal += depNet;
    next.dep.netProfit += depNet;
    next.dep.tax += depTax;
  }

  next.kr.bal += next.kr.bal * (ev.kr / 100);
  next.us.bal += next.us.bal * (ev.us / 100);

  for (let m = 0; m < deltaMonths; m++) {
    let monthUsed = 0;
    next.contracts.forEach((c) => {
      if (c.status !== "active") return;
      const maxM = getContractMaxMonths(c);
      if (c.paidMonths < maxM) {
        c.paid += c.monthly;
        c.paidMonths += 1;
        monthUsed += c.monthly;
      }
      c.elapsedMonths += 1;
      if (c.type === "sav" && c.elapsedMonths >= 12) {
        const gross = c.paid * (c.rate / 100) * 0.5417;
        const tax = gross * 0.154;
        const matVal = c.paid + (gross - tax);
        c.status = "matured";
        c.finalVal = matVal;
        c.taxPaid += tax;
        next.cash += matVal;
      }
    });
    next.cash += Math.max(0, MONTHLY_LIMIT - monthUsed);
    next.injected += MONTHLY_LIMIT;
  }

  (["dep", "kr", "us"] as GroupBKey[]).forEach((key) => {
    const p = next[key];
    if (p.autoMonthly <= 0) return;
    const actual = Math.min(Math.floor(next.cash), p.autoMonthly * deltaMonths);
    if (actual <= 0) return;
    next.cash -= actual;
    p.prin += actual;
    p.totalBuy += actual;

    if (key === "dep") {
      const halfGross = actual * (Math.pow(1 + ev.dep / 100, deltaMonths / 12) - 1) * 0.5;
      const halfTax = halfGross * 0.154;
      const halfNet = halfGross - halfTax;
      p.bal += actual + halfNet;
      next.dep.netProfit += halfNet;
      p.tax += halfTax;
    } else if (key === "kr") {
      p.bal += actual + actual * (ev.kr / 100) * 0.5;
    } else {
      p.bal += actual + actual * (ev.us / 100) * 0.5;
    }
  });

  next.curY = ev.y;
  next.curM = ev.m;
  next.lastDeltaMonths = deltaMonths;
  next.pastIssues = [ev, ...next.pastIssues];
  next.idx += 1;

  if (next.idx >= EVENTS.length && !next.finalSettled) {
    next.dep.autoMonthly = 0;
    next.kr.autoMonthly = 0;
    next.us.autoMonthly = 0;
    const cashBeforeLiq = next.cash;
    next.finalSnap = buildSnapshot(next, cashBeforeLiq);
    next.finalSnap.isComplete = true;

    if (next.kr.bal > 0) {
      const tax = next.kr.bal * KR_STOCK_TAX;
      const net = next.kr.bal - tax;
      next.kr.finalHoldNet = net;
      next.kr.finalHoldCost = next.kr.prin;
      next.kr.realizedNet += net - next.kr.prin;
      next.kr.tax += tax;
      next.cash += net;
      next.kr.bal = 0;
      next.kr.prin = 0;
    }
    if (next.us.bal > 0) {
      const gain = next.us.bal - next.us.prin;
      let tax = 0;
      if (gain > 0) {
        const dedUsed = Math.min(next.usDedLeft, gain);
        next.usDedLeft -= dedUsed;
        tax = (gain - dedUsed) * 0.22;
      }
      const net = next.us.bal - tax;
      next.us.finalHoldNet = net;
      next.us.finalHoldCost = next.us.prin;
      next.us.realizedNet += net - next.us.prin;
      next.us.tax += tax;
      next.cash += net;
      next.us.bal = 0;
      next.us.prin = 0;
    }
    if (next.dep.bal > 0) {
      next.dep.finalHoldNet = next.dep.bal;
      next.dep.finalHoldCost = next.dep.prin;
      next.cash += next.dep.bal;
      next.dep.bal = 0;
      next.dep.prin = 0;
    }
    next.contracts.forEach((c) => {
      if (c.status !== "active") return;
      const v = getContractValues(c);
      if (c.type === "sav") {
        if (c.paid > 0) c.taxPaid += c.paid * 0.005 * (c.elapsedMonths / 12) * 0.54 * 0.154;
        c.status = "final_settled";
        c.finalVal = v.refund;
        next.cash += v.refund;
      } else if (c.type === "life") {
        c.status = "final_settled";
        c.finalVal = v.refund;
        next.cash += v.refund;
      } else {
        c.status = "pension_finalized";
        c.finalVal = v.accum;
      }
    });
    next.finalSettled = true;
  }

  return next;
}

export default function Tab1HistoricalSim({ onShowToast }: Tab1Props) {
  const [S, setS] = useState<SimState>(() => createInitialSimState());
  const [step, setStep] = useState<WizardStep>(1);
  const [showTimeline, setShowTimeline] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const [surrenderId, setSurrenderId] = useState<string | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [openAutoBox, setOpenAutoBox] = useState<Record<GroupBKey, boolean>>({
    dep: false,
    kr: false,
    us: false,
  });

  const done = S.idx >= EVENTS.length;
  const curMkt = S.idx === 0 ? INITIAL_ISSUE : EVENTS[Math.min(S.idx - 1, EVENTS.length - 1)];
  const prevMkt = S.idx === 0 ? null : S.idx === 1 ? INITIAL_ISSUE : EVENTS[S.idx - 2];
  const nextEv = done ? EVENTS[EVENTS.length - 1] : EVENTS[S.idx];

  const st = useMemo(() => computeStats(S), [S]);
  const contractMonthly = useMemo(
    () =>
      S.contracts.reduce((acc, c) => {
        if (c.status === "active" && c.paidMonths < getContractMaxMonths(c)) {
          return acc + c.monthly;
        }
        return acc;
      }, 0),
    [S.contracts]
  );

  const autoMonthlyTotal =
    S.dep.autoMonthly + S.kr.autoMonthly + S.us.autoMonthly;

  const fixedMonthly = contractMonthly + autoMonthlyTotal;
  const remMonthly = Math.max(0, MONTHLY_LIMIT - fixedMonthly);
  const remMan = Math.floor(remMonthly / 10_000);
  const fixedMan = Math.round(fixedMonthly / 10_000);
  const usedMonthlyPct = Math.min(100, (fixedMonthly / MONTHLY_LIMIT) * 100);
  const cashMan = Math.floor(S.cash / 10_000);

  const reportSnapshot = useMemo(
    () => (reportOpen ? (S.finalSettled && S.finalSnap ? S.finalSnap : buildSnapshot(S)) : null),
    [reportOpen, S]
  );

  const handleAdvance = (steps: number) => {
    if (done) return;
    let cur = S;
    const count = Math.min(steps, EVENTS.length - cur.idx);
    for (let i = 0; i < count; i++) cur = stepSingleEvent(cur);
    setS(cur);
    setStep(1); // 다음 이슈로 넘어가면 자동으로 1단계(이슈 확인)로 복귀
    if (cur.idx >= EVENTS.length) {
      onShowToast("2024년 12월 최종 정산 완료! 은퇴 자산 성적표가 발급되었습니다.", "ok");
      setReportOpen(true);
    }
  };

  const handleReset = () => {
    setS(createInitialSimState());
    setStep(1);
    setSurrenderId(null);
    onShowToast("1998년 1월(IMF 직후) 초기 상태로 리셋되었습니다.");
  };

  const setInput = (key: ContractType | GroupBKey, val: number) => {
    setS((prev) => ({ ...prev, inputs: { ...prev.inputs, [key]: Math.max(0, Math.round(val)) } }));
  };

  const enrollContract = (type: ContractType) => {
    if (done) return;
    const reqMan = S.inputs[type] || 0;
    if (reqMan <= 0) return onShowToast("가입할 월 납입액(만원)을 입력해 주세요.", "warn");
    const monthly = Math.min(reqMan * 10_000, remMonthly);
    if (monthly <= 0) return onShowToast("배정 가능한 월 잉여자금 한도(월 50만 원)가 부족합니다.", "warn");

    const rate = type === "sav" ? curMkt.sav : type === "life" ? curMkt.lifeR : curMkt.annR;
    const payYears = type === "ann" ? S.annPayYears : type === "life" ? 5 : 1;
    const startLabel = fmtShortYM(S.curY, S.curM);
    const nextNum = S.seq[type] + 1;

    setS((prev) => ({
      ...prev,
      seq: { ...prev.seq, [type]: nextNum },
      inputs: { ...prev.inputs, [type]: 0 },
      contracts: [
        ...prev.contracts,
        {
          id: `${type}-${nextNum}-${Date.now()}`,
          num: nextNum,
          type,
          payYears,
          payMonths: payYears * 12,
          startLabel,
          monthly,
          rate,
          paidMonths: 0,
          elapsedMonths: 0,
          paid: 0,
          status: "active",
          finalVal: 0,
          taxPaid: 0,
        },
      ],
    }));
    const label =
      type === "sav" ? `적금 #${nextNum}` : type === "life" ? "단기납 보험" : `연금보험 ${payYears}년납`;
    onShowToast(`${label} (월 ${Math.round(monthly / 10_000)}만, 연 ${rate.toFixed(1)}%) 가입 완료!`, "ok");
  };

  const confirmSurrender = () => {
    if (!surrenderId) return;
    const target = S.contracts.find((c) => c.id === surrenderId && c.status === "active");
    if (!target) return setSurrenderId(null);
    const v = getContractValues(target);
    setS((prev) => {
      const next = structuredClone(prev);
      const c = next.contracts.find((item) => item.id === surrenderId);
      if (c && c.status === "active") {
        if (c.type === "sav" && c.paid > 0) {
          c.taxPaid += c.paid * 0.005 * (c.elapsedMonths / 12) * 0.54 * 0.154;
        }
        c.status = "surrendered";
        c.finalVal = v.refund;
        next.cash += v.refund;
      }
      return next;
    });
    setSurrenderId(null);
    onShowToast(`계약 해지 완료: ${fmtKRW(v.refund)} 보유 현금 입금`, v.refund >= target.paid ? "ok" : "warn");
  };

  const execGroupB = (key: GroupBKey, mode: "in" | "out" | "allIn" | "allOut") => {
    if (done) return;
    const p = S[key];
    const reqAmount =
      mode === "in" || mode === "out"
        ? (S.inputs[key] || 0) * 10_000
        : mode === "allIn"
        ? Math.floor(S.cash)
        : Math.floor(p.bal);

    if (reqAmount <= 0) {
      return onShowToast(
        mode === "in" || mode === "allIn" ? "보유 현금 또는 입력 금액을 확인하세요." : "보유 잔액이 없습니다.",
        "warn"
      );
    }

    let toastMsg = "";
    setS((prev) => {
      const next = structuredClone(prev);
      const acc = next[key];
      if (mode === "in" || mode === "allIn") {
        const add = Math.min(reqAmount, Math.floor(next.cash));
        if (add <= 0) return prev;
        next.cash -= add;
        acc.bal += add;
        acc.prin += add;
        acc.totalBuy += add;
        next.inputs[key] = 0;
        const lbl = key === "dep" ? "예금 입금" : key === "kr" ? "한국주가 매수" : "미국주가 매수";
        toastMsg = `${lbl}: ${fmtKRW(add)} 완료`;
      } else {
        const sub = Math.min(reqAmount, Math.floor(acc.bal));
        if (sub <= 0) return prev;
        const costBasis = acc.bal > 0 ? acc.prin * (sub / acc.bal) : acc.prin;
        acc.prin = Math.max(0, acc.prin - costBasis);
        acc.bal -= sub;
        if (key === "dep") {
          acc.midSellNet += sub;
          acc.midSellCost += costBasis;
          next.cash += sub;
          toastMsg = `예금 출금: ${fmtKRW(sub)} 보유 현금 이동`;
        } else if (key === "kr") {
          const tax = sub * KR_STOCK_TAX;
          const netOut = sub - tax;
          acc.tax += tax;
          next.kr.realizedNet += netOut - costBasis;
          acc.midSellNet += netOut;
          acc.midSellCost += costBasis;
          next.cash += netOut;
          toastMsg = `한국주가 매도: ${fmtKRW(netOut)} 입금`;
        } else {
          const grossGain = sub - costBasis;
          let tax = 0;
          if (grossGain > 0) {
            const dedUsed = Math.min(next.usDedLeft, grossGain);
            next.usDedLeft -= dedUsed;
            tax = (grossGain - dedUsed) * 0.22;
          }
          const netOut = sub - tax;
          acc.tax += tax;
          next.us.realizedNet += netOut - costBasis;
          acc.midSellNet += netOut;
          acc.midSellCost += costBasis;
          next.cash += netOut;
          toastMsg = `미국주가 매도: ${fmtKRW(netOut)} 입금`;
        }
        if (acc.bal < 1) {
          acc.bal = 0;
          acc.prin = 0;
        }
        next.inputs[key] = 0;
      }
      return next;
    });
    if (toastMsg) onShowToast(toastMsg, "ok");
  };

  const toggleAutoInvest = (key: GroupBKey, start: boolean) => {
    if (done) return;
    const label = key === "dep" ? "예금" : key === "kr" ? "한국주가" : "미국주가";
    if (start) {
      const reqMan = S.autoInputs[key] || 0;
      if (reqMan <= 0) return onShowToast("자동투자할 월 금액(만원)을 입력해 주세요.", "warn");
      setS((prev) => ({ ...prev, [key]: { ...prev[key], autoMonthly: reqMan * 10_000 } }));
      setOpenAutoBox((prev) => ({ ...prev, [key]: false }));
      onShowToast(`${label} 월 ${reqMan}만 원 자동투자 시작!`, "ok");
    } else {
      setS((prev) => ({
        ...prev,
        [key]: { ...prev[key], autoMonthly: 0 },
        autoInputs: { ...prev.autoInputs, [key]: 0 },
      }));
      onShowToast(`${label} 월 자동투자가 중지되었습니다.`);
    }
  };

  const surrenderTarget = surrenderId
    ? S.contracts.find((c) => c.id === surrenderId && c.status === "active") ?? null
    : null;

  const rateDiffEl = (cur: number, prev: number | null) => {
    if (prev === null) return <span className="text-[11px] text-slate-400">기준</span>;
    const diff = +(cur - prev).toFixed(1);
    if (diff > 0) return <span className="text-[11px] font-bold text-emerald-400">▲+{diff.toFixed(1)}</span>;
    if (diff < 0) return <span className="text-[11px] font-bold text-rose-400">▼{diff.toFixed(1)}</span>;
    return <span className="text-[11px] text-slate-400">보합</span>;
  };

  const krEstTax = S.kr.bal * KR_STOCK_TAX;
  const krNetPayout = S.kr.bal - krEstTax;
  const usEstTax = Math.max(0, Math.max(0, S.us.bal - S.us.prin) - S.usDedLeft) * 0.22;
  const usNetPayout = S.us.bal - usEstTax;
  const finalAfterTaxTotal = st.confirmedTotal + krNetPayout + usNetPayout;
  const finalAfterTaxProfit = finalAfterTaxTotal - S.injected;
  const finalAfterTaxPct = S.injected > 0 ? (finalAfterTaxProfit / S.injected) * 100 : 0;

  return (
    <div className="space-y-4 tabular-nums print:hidden">
      {/* =================================================================== */}
      {/* 1. 상단 '2대 자금 주머니' 히어로 보드 (목돈 vs 월급)                 */}
      {/* =================================================================== */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
        {/* 시점 & 유틸리티 바 */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-lg bg-slate-900 text-white text-xs sm:text-sm font-black">
              {done ? "2024년 12월 최종 완료" : fmtYM(S.curY, S.curM)} · 이슈 {S.idx}/{EVENTS.length}
            </span>
            <span className="text-xs font-bold text-slate-500">
              총 확정자산 <strong className="text-slate-900">{fmtKRW(st.confirmedTotal)}</strong>
              {st.stockTotal > 0 && (
                <>
                  {" · "}주식평가 <strong className="text-blue-700">{fmtKRW(st.stockTotal)}</strong>
                </>
              )}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className="cursor-pointer inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs"
            >
              <FileText className="w-3.5 h-3.5" /> 성적표
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold rounded-lg text-xs"
            >
              <RotateCcw className="w-3.5 h-3.5" /> 리셋
            </button>
          </div>
        </div>

        {/* 2대 자금 주머니 (가장 눈에 띄는 핵심 영역) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* 주머니 A: 월급 (매달 늘어나는 추가투자 가능 자산) */}
          <div
            onClick={() => setStep(2)}
            className={`cursor-pointer rounded-2xl p-4 border-2 transition-all ${
              step === 2
                ? "bg-indigo-50/90 border-indigo-500 ring-2 ring-indigo-200"
                : "bg-indigo-50/40 border-indigo-200 hover:border-indigo-400"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                  <Coins className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-extrabold text-indigo-800">
                    매달 늘어나는 월급 (추가투자 가능)
                  </div>
                  <div className="text-[11px] text-indigo-600 font-semibold">
                    적금 · 단기납 보험 · 연금보험 배정용
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-xl sm:text-2xl font-black text-indigo-950">
                  월 {remMan}만 원
                </div>
                <div className="text-[11px] font-bold text-indigo-600">
                  계약 {Math.round(contractMonthly / 10_000)}만 · 자동투자 {Math.round(autoMonthlyTotal / 10_000)}만 사용중
                </div>
              </div>
            </div>
            <div className="mt-2.5 h-2 rounded-full bg-indigo-200/70 overflow-hidden">
              <div
                style={{ width: `${usedMonthlyPct}%` }}
                className="h-full bg-indigo-600 transition-all duration-300"
              />
            </div>
          </div>

          {/* 주머니 B: 현재 자산 (목돈 / 보유 현금) */}
          <div
            onClick={() => setStep(3)}
            className={`cursor-pointer rounded-2xl p-4 border-2 transition-all ${
              step === 3
                ? "bg-amber-50/90 border-amber-500 ring-2 ring-amber-200"
                : "bg-amber-50/40 border-amber-200 hover:border-amber-400"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                  <Wallet className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-extrabold text-amber-900">
                    현재 보유 목돈 (즉시 투자 가능 현금)
                  </div>
                  <div className="text-[11px] text-amber-700 font-semibold">
                    정기예금 · 한국주식 · 미국주식 운용용
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-xl sm:text-2xl font-black text-amber-950">
                  {fmtKRW(S.cash)}
                </div>
                <div className="text-[11px] font-bold text-amber-700">
                  미배정 월급은 매월 현금으로 자동 적립
                </div>
              </div>
            </div>
            <div className="mt-2.5 flex items-center justify-between text-[11px] font-bold text-amber-800/80">
              <span>누적 투입원금 {fmtKRW(S.injected)}</span>
              <span>누적 세금 -{fmtKRW(st.totalTax)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* =================================================================== */}
      {/* 2. 3단계 위자드 스텝퍼 (클릭으로 자유 이동 가능)                      */}
      {/* =================================================================== */}
      <div className="grid grid-cols-3 gap-2 bg-slate-100 p-1.5 rounded-2xl border border-slate-200">
        {(
          [
            { id: 1 as WizardStep, icon: Newspaper, title: "STEP 1. 경제 이슈", sub: fmtShortYM(curMkt.y, curMkt.m) },
            { id: 2 as WizardStep, icon: Coins, title: "STEP 2. 월급 분배", sub: `잔여 월 ${remMan}만` },
            { id: 3 as WizardStep, icon: Wallet, title: "STEP 3. 목돈 분배", sub: fmtKRW(S.cash) },
          ]
        ).map((item) => {
          const Icon = item.icon;
          const active = step === item.id;
          const passed = step > item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setStep(item.id)}
              className={`cursor-pointer flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-left transition-all ${
                active
                  ? "bg-blue-600 text-white shadow-sm"
                  : passed
                  ? "bg-white text-slate-800 border border-slate-200"
                  : "text-slate-500 hover:bg-white/60"
              }`}
            >
              {passed ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              ) : (
                <Icon className="w-4 h-4 shrink-0" />
              )}
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-extrabold truncate">{item.title}</div>
                <div className={`text-[11px] font-semibold truncate ${active ? "text-blue-100" : "text-slate-400"}`}>
                  {item.sub}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* =================================================================== */}
      {/* 3. 단계별 본문 영역 (한 번에 한 단계만 깔끔하게 표시)                 */}
      {/* =================================================================== */}

      {/* STEP 1: 경제 이슈 확인 */}
      {step === 1 && (
        <div className="bg-slate-900 text-white rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="px-2.5 py-0.5 text-xs font-extrabold rounded bg-amber-500/20 text-amber-300 border border-amber-400/30">
                  {fmtYM(curMkt.y, curMkt.m)}
                </span>
                <span className="px-2.5 py-0.5 text-xs font-bold rounded bg-rose-500/20 text-rose-300 border border-rose-400/30">
                  [{curMkt.tag}]
                </span>
                <span className="px-2.5 py-0.5 text-xs text-slate-300 bg-slate-800 rounded border border-slate-700">
                  {S.idx === 0 ? "초기 기준" : `+${S.lastDeltaMonths}개월 경과`}
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-black leading-snug">{curMkt.t}</h2>
            </div>
            <button
              type="button"
              onClick={() => setShowTimeline((p) => !p)}
              className="cursor-pointer inline-flex items-center gap-1 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold rounded-lg text-xs"
            >
              이전 이슈 ({S.pastIssues.length})
              {showTimeline ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>

          <p className="text-sm text-slate-200 leading-relaxed">{curMkt.d}</p>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {[
              { label: "예금 금리", val: `연 ${curMkt.dep.toFixed(1)}%`, cls: "text-sky-300", sub: rateDiffEl(curMkt.dep, prevMkt ? prevMkt.dep : null) },
              { label: "적금 금리", val: `연 ${curMkt.sav.toFixed(1)}%`, cls: "text-emerald-300", sub: rateDiffEl(curMkt.sav, prevMkt ? prevMkt.sav : null) },
              { label: "단기납(10년후)", val: `연 ${curMkt.lifeR.toFixed(1)}%`, cls: "text-indigo-300", sub: rateDiffEl(curMkt.lifeR, prevMkt ? prevMkt.lifeR : null) },
              { label: "연금(완납후)", val: `연 ${curMkt.annR.toFixed(1)}%`, cls: "text-violet-300", sub: rateDiffEl(curMkt.annR, prevMkt ? prevMkt.annR : null) },
              { label: "한국 KOSPI", val: fmtPct(curMkt.kr), cls: curMkt.kr >= 0 ? "text-emerald-400" : "text-rose-400", sub: <span className={`text-xs font-bold ${curMkt.kr >= 0 ? "text-emerald-400" : "text-rose-400"}`}>{curMkt.kr >= 0 ? "▲ 상승" : "▼ 하락"}</span> },
              { label: "미국 S&P500", val: fmtPct(curMkt.us), cls: curMkt.us >= 0 ? "text-emerald-400" : "text-rose-400", sub: <span className={`text-xs font-bold ${curMkt.us >= 0 ? "text-emerald-400" : "text-rose-400"}`}>{curMkt.us >= 0 ? "▲ 상승" : "▼ 하락"}</span> },
            ].map((item) => (
              <div key={item.label} className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-3">
                <div className="text-xs text-slate-400 font-semibold">{item.label}</div>
                <div className="flex items-baseline justify-between gap-1 mt-1">
                  <span className={`text-base font-black ${item.cls}`}>{item.val}</span>
                  {item.sub}
                </div>
              </div>
            ))}
          </div>

          {showTimeline && (
            <div className="pt-3 border-t border-slate-700/80 max-h-44 overflow-y-auto space-y-1.5">
              {S.pastIssues.length === 0 ? (
                <div className="text-xs text-slate-400">아직 지나간 이슈가 없습니다.</div>
              ) : (
                S.pastIssues.map((e, i) => (
                  <div key={`${e.dt}-${i}`} className="flex flex-wrap items-center justify-between gap-2 bg-slate-800/70 rounded-lg px-3 py-1.5 text-xs">
                    <div className="truncate">
                      <span className="text-amber-300 font-bold mr-1.5">{fmtShortYM(e.y, e.m)}</span>
                      <span className="text-slate-200">{e.t}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 text-[11px] font-bold">
                      <span className="text-sky-300">예금 {e.dep.toFixed(1)}%</span>
                      <span className={e.kr >= 0 ? "text-emerald-400" : "text-rose-400"}>KR {fmtPct(e.kr)}</span>
                      <span className={e.us >= 0 ? "text-emerald-400" : "text-rose-400"}>US {fmtPct(e.us)}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* STEP 2: 월급(월 잉여자금) 분배 */}
      {step === 2 && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {(
            [
              { type: "sav" as ContractType, title: "적금 (1년납)", dot: "bg-emerald-500", border: "border-emerald-200", extra: null, tax: "이자세 15.4%", rate: `연 ${curMkt.sav.toFixed(1)}%`, desc: "12개월 만기 시 세후 원리금 현금 입금" },
              { type: "life" as ContractType, title: "단기납 보험 (5년납)", dot: "bg-indigo-600", border: "border-indigo-200", extra: { text: "환급금 O", cls: "bg-emerald-100 text-emerald-700" }, tax: "비과세", rate: `10년후 ${curMkt.lifeR.toFixed(1)}%`, desc: "5년 미만 50% · 7년 100% · 10년 140%" },
              { type: "ann" as ContractType, title: "연금보험", dot: "bg-violet-600", border: "border-violet-200", extra: { text: "환급금 X", cls: "bg-rose-100 text-rose-700" }, tax: "비과세", rate: `완납후 ${curMkt.annR.toFixed(1)}%`, desc: "완납 전 5% · 완납 후 가입이율 복리" },
            ]
          ).map((card) => {
            const activeList = S.contracts.filter((c) => c.type === card.type && c.status === "active");
            return (
              <div key={card.type} className={`bg-white rounded-2xl border ${card.border} shadow-sm p-4 flex flex-col justify-between gap-3`}>
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${card.dot}`} />
                      <h4 className="text-sm sm:text-base font-extrabold text-slate-900 truncate">{card.title}</h4>
                      {card.extra && (
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold shrink-0 ${card.extra.cls}`}>
                          {card.extra.text}
                        </span>
                      )}
                    </div>
                    <span className="px-2 py-0.5 rounded bg-indigo-600 text-white text-xs font-bold shrink-0">
                      {card.rate}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">{card.desc} ({card.tax})</p>

                  <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/80 space-y-2">
                    <div className="grid grid-cols-4 gap-1.5 text-xs font-bold">
                      {[10, 20, 30].map((v) => (
                        <button
                          key={v}
                          type="button"
                          disabled={done}
                          onClick={() => setInput(card.type, Math.min(remMan, (S.inputs[card.type] || 0) + v))}
                          className="cursor-pointer disabled:opacity-50 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-indigo-50 text-indigo-700"
                        >
                          +{v}만
                        </button>
                      ))}
                      <button
                        type="button"
                        disabled={done}
                        onClick={() => setInput(card.type, remMan)}
                        className="cursor-pointer disabled:opacity-50 py-1.5 rounded-lg bg-indigo-100 hover:bg-indigo-200 text-indigo-800"
                      >
                        잔여최대
                      </button>
                    </div>

                    {card.type === "ann" && (
                      <div className="grid grid-cols-6 gap-1">
                        {ANN_PAY_OPTIONS.map((yr) => (
                          <button
                            key={yr}
                            type="button"
                            disabled={done}
                            onClick={() => setS((prev) => ({ ...prev, annPayYears: yr }))}
                            className={`cursor-pointer py-1 rounded text-[11px] font-bold ${
                              S.annPayYears === yr ? "bg-violet-600 text-white" : "bg-white border border-slate-200 text-slate-600"
                            }`}
                          >
                            {yr}년
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={0}
                        disabled={done}
                        value={S.inputs[card.type]}
                        onChange={(e) => setInput(card.type, Number(e.target.value) || 0)}
                        className="w-20 px-2.5 py-1.5 text-right text-sm font-black border border-slate-300 rounded-lg bg-white"
                      />
                      <span className="text-xs text-slate-500 mr-auto">만원/월</span>
                      <button
                        type="button"
                        disabled={done}
                        onClick={() => enrollContract(card.type)}
                        className="cursor-pointer disabled:opacity-50 px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold"
                      >
                        신규 가입
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="text-xs font-bold text-slate-500 mb-1">보유 계약 ({activeList.length}건)</div>
                  {activeList.length === 0 ? (
                    <div className="text-xs text-slate-400 text-center py-2.5 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                      가입된 계약 없음
                    </div>
                  ) : (
                    <div className="space-y-1.5 max-h-32 overflow-y-auto">
                      {activeList.map((c) => {
                        const v = getContractValues(c);
                        const maxM = getContractMaxMonths(c);
                        return (
                          <div key={c.id} className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs">
                            <div className="min-w-0">
                              <div className="font-bold text-slate-800 truncate">
                                {c.type === "sav" ? `#${c.num}` : c.type === "life" ? "단기납" : `연금${c.payYears}년`} ({c.startLabel}) · 월{Math.round(c.monthly / 10_000)}만
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {c.paidMonths}/{maxM}m · <b className={v.refund >= c.paid ? "text-emerald-600" : "text-rose-600"}>{fmtKRW(v.refund)}</b>
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={done}
                              onClick={() => setSurrenderId(c.id)}
                              className="cursor-pointer disabled:opacity-50 px-2.5 py-1 rounded bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold shrink-0"
                            >
                              해지
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* STEP 3: 목돈(보유 현금) 분배 */}
      {step === 3 && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {(
            [
              { key: "dep" as GroupBKey, title: "예금 (정기예금)", dot: "bg-blue-600", rate: `연 ${curMkt.dep.toFixed(1)}%`, isStock: false },
              { key: "kr" as GroupBKey, title: "한국주가 (KOSPI)", dot: "bg-amber-500", rate: `직전 ${fmtPct(curMkt.kr)}`, isStock: true },
              { key: "us" as GroupBKey, title: "미국주가 (S&P 500)", dot: "bg-slate-700", rate: `직전 ${fmtPct(curMkt.us)}`, isStock: true },
            ]
          ).map((card) => {
            const p = S[card.key];
            const maxMan = Math.max(cashMan, Math.floor(p.bal / 10_000));
            const unreal = p.bal - p.prin;
            const unrealPct = p.prin > 0 ? (unreal / p.prin) * 100 : 0;
            const isAutoOn = p.autoMonthly > 0;
            const autoMan = Math.round(p.autoMonthly / 10_000);
            const isAutoOpen = openAutoBox[card.key];

            return (
              <div
                key={card.key}
                className={`bg-white rounded-2xl border shadow-sm p-4 flex flex-col justify-between gap-3 ${
                  p.bal > 0 ? "border-blue-400 ring-1 ring-blue-400/20" : "border-slate-200"
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${card.dot}`} />
                      <h4 className="text-sm sm:text-base font-extrabold text-slate-900 truncate">{card.title}</h4>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-xs font-bold shrink-0">
                      {card.rate}
                    </span>
                  </div>

                  <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/80 space-y-2">
                    <div className="grid grid-cols-4 gap-1.5 text-xs font-bold">
                      {[10, 50, 100, 500].map((v) => (
                        <button
                          key={v}
                          type="button"
                          disabled={done}
                          onClick={() => setInput(card.key, Math.min(maxMan, (S.inputs[card.key] || 0) + v))}
                          className="cursor-pointer disabled:opacity-50 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-blue-50 text-blue-700"
                        >
                          +{v}만
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={0}
                        disabled={done}
                        value={S.inputs[card.key]}
                        onChange={(e) => setInput(card.key, Number(e.target.value) || 0)}
                        className="w-20 px-2.5 py-1.5 text-right text-sm font-black border border-slate-300 rounded-lg bg-white"
                      />
                      <span className="text-xs text-slate-400 mr-auto">만원</span>
                      <button type="button" disabled={done} onClick={() => execGroupB(card.key, "in")} className="cursor-pointer disabled:opacity-50 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold">
                        {card.isStock ? "매수" : "입금"}
                      </button>
                      <button type="button" disabled={done} onClick={() => execGroupB(card.key, "out")} className="cursor-pointer disabled:opacity-50 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold">
                        {card.isStock ? "매도" : "출금"}
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button type="button" disabled={done} onClick={() => execGroupB(card.key, "allIn")} className="cursor-pointer disabled:opacity-50 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold">
                        전액 {card.isStock ? "매수" : "입금"}
                      </button>
                      <button type="button" disabled={done} onClick={() => execGroupB(card.key, "allOut")} className="cursor-pointer disabled:opacity-50 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold">
                        전액 {card.isStock ? "매도" : "출금"}
                      </button>
                    </div>
                  </div>

                  {/* 월 자동투자 토글 */}
                  <div className={`rounded-xl px-3 py-2 border ${isAutoOn ? "bg-emerald-50/70 border-emerald-200" : "bg-slate-50 border-slate-200"}`}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs">
                        <span className="font-bold text-slate-700">자동투자</span>
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold ${isAutoOn ? "bg-emerald-600 text-white" : "bg-slate-200 text-slate-600"}`}>
                          {isAutoOn ? `ON · 월 ${autoMan}만` : "OFF"}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setOpenAutoBox((prev) => ({ ...prev, [card.key]: !prev[card.key] }))}
                        className="cursor-pointer inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-blue-600"
                      >
                        <SlidersHorizontal className="w-3 h-3" />
                        {isAutoOpen ? "닫기" : "설정"}
                      </button>
                    </div>

                    {isAutoOpen && (
                      <div className="mt-2 pt-2 border-t border-slate-200/80 flex items-center gap-1.5">
                        <input
                          type="number"
                          min={0}
                          disabled={done}
                          value={S.autoInputs[card.key] || (isAutoOn ? autoMan : 0)}
                          onChange={(e) =>
                            setS((prev) => ({
                              ...prev,
                              autoInputs: { ...prev.autoInputs, [card.key]: Math.max(0, Number(e.target.value) || 0) },
                            }))
                          }
                          className="w-16 px-2 py-1 text-right text-xs font-bold border border-slate-300 rounded-md bg-white"
                        />
                        <span className="text-[11px] text-slate-500 mr-auto">만/월</span>
                        <button type="button" disabled={done} onClick={() => toggleAutoInvest(card.key, true)} className="cursor-pointer disabled:opacity-50 px-2.5 py-1 rounded bg-emerald-600 text-white text-xs font-bold">
                          시작
                        </button>
                        <button type="button" disabled={done || !isAutoOn} onClick={() => toggleAutoInvest(card.key, false)} className="cursor-pointer disabled:opacity-50 px-2.5 py-1 rounded bg-rose-600 text-white text-xs font-bold">
                          중지
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                  {card.isStock ? (
                    <>
                      <div className="flex justify-between"><span className="text-slate-500">평가액</span><b className="text-slate-900">{fmtKRW(p.bal)}</b></div>
                      <div className="flex justify-between"><span className="text-slate-500">수익률</span><b className={unrealPct >= 0 ? "text-emerald-600" : "text-rose-600"}>{p.prin > 0 ? fmtPct(unrealPct) : "0.0%"}</b></div>
                      <div className="flex justify-between"><span className="text-slate-500">원금</span><b className="text-slate-700">{fmtKRW(p.prin)}</b></div>
                      <div className="flex justify-between"><span className="text-slate-500">손익</span><b className={unreal >= 0 ? "text-emerald-600" : "text-rose-600"}>{fmtSigned(unreal)}</b></div>
                    </>
                  ) : (
                    <>
                      <div className="flex justify-between"><span className="text-slate-500">예치액</span><b className="text-slate-900">{fmtKRW(p.bal)}</b></div>
                      <div className="flex justify-between"><span className="text-slate-500">세후이자</span><b className="text-emerald-600">{fmtSigned(S.dep.netProfit)}</b></div>
                      <div className="flex justify-between"><span className="text-slate-500">원금</span><b className="text-slate-700">{fmtKRW(p.prin)}</b></div>
                      <div className="flex justify-between"><span className="text-slate-500">세금</span><b className="text-rose-600">-{fmtKRW(p.tax)}</b></div>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* =================================================================== */}
      {/* 4. 하단 [이전 / 다음] 위자드 액션 바                                 */}
      {/* =================================================================== */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div>
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((prev) => (prev - 1) as WizardStep)}
              className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs sm:text-sm font-extrabold transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              {step === 2 ? "이전: 경제 이슈" : "이전: 월급 분배"}
            </button>
          ) : (
            <span className="text-xs text-slate-500 font-semibold">
              이슈 확인 후 다음 버튼을 눌러 자산을 분배하세요.
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!done && (
            <button
              type="button"
              onClick={() => handleAdvance(2)}
              className="cursor-pointer inline-flex items-center gap-1 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors"
            >
              <FastForward className="w-3.5 h-3.5" /> +1년 빠르게 진행
            </button>
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep((prev) => (prev + 1) as WizardStep)}
              className="cursor-pointer inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-extrabold shadow-sm transition-colors"
            >
              {step === 1 ? "다음: 월급(50만) 분배하기" : "다음: 목돈(현금) 분배하기"}
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={done}
              onClick={() => handleAdvance(1)}
              className="cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-extrabold shadow-sm transition-colors"
            >
              {done ? "2024년 12월 완료" : `분배 완료 · 다음 시점 (${fmtYM(nextEv.y, nextEv.m)})`}
              {!done && <ChevronRight className="w-4 h-4" />}
            </button>
          )}
        </div>
      </div>

      {/* =================================================================== */}
      {/* 5. 전체 수익·세금 요약표 (접기/펼치기 아코디언)                       */}
      {/* =================================================================== */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        <button
          type="button"
          onClick={() => setShowSummary((p) => !p)}
          className="cursor-pointer w-full px-5 py-3.5 flex items-center justify-between gap-2 hover:bg-slate-50 transition-colors"
        >
          <div className="flex items-center gap-2">
            <Table2 className="w-4 h-4 text-slate-600" />
            <span className="text-sm font-extrabold text-slate-800">
              전체 상품별 누적 수익 및 세금 요약표
            </span>
            <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full">
              세후 예상 합계 {fmtKRW(finalAfterTaxTotal)} ({fmtPct(finalAfterTaxPct)})
            </span>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-500">
            {showSummary ? "접기" : "펼치기"}
            {showSummary ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </span>
        </button>

        {showSummary && (
          <div className="overflow-x-auto border-t border-slate-100">
            <table className="w-full min-w-[700px] text-left border-collapse text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">상품명</th>
                  <th className="py-2.5 px-3">금리/수익률</th>
                  <th className="py-2.5 px-3 text-right">투입원금</th>
                  <th className="py-2.5 px-3 text-right">평가액/환급금</th>
                  <th className="py-2.5 px-3 text-right">누적 세금</th>
                  <th className="py-2.5 px-3 text-right">누적 수익금</th>
                  <th className="py-2.5 px-3 text-right bg-blue-50/70 text-blue-900 font-extrabold">세후 실수령액</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {S.contracts.map((c) => {
                  const v = getContractValues(c);
                  const profit = v.refund - c.paid;
                  const pct = c.paid > 0 ? (profit / c.paid) * 100 : 0;
                  const name = c.type === "sav" ? `적금 #${c.num}` : c.type === "life" ? "단기납 보험" : `연금 ${c.payYears}년납`;
                  return (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="py-2 px-3 font-bold text-slate-900">{name} ({c.startLabel})</td>
                      <td className="py-2 px-3 text-indigo-700 font-semibold">연 {c.rate.toFixed(1)}%</td>
                      <td className="py-2 px-3 text-right">{fmtKRW(c.paid)}</td>
                      <td className="py-2 px-3 text-right">{fmtKRW(v.refund)}</td>
                      <td className="py-2 px-3 text-right">{c.type === "sav" ? `-${fmtKRW(c.taxPaid)}` : "비과세"}</td>
                      <td className={`py-2 px-3 text-right font-bold ${profit >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                        {fmtSigned(profit)} ({fmtPct(pct)})
                      </td>
                      <td className="py-2 px-3 text-right font-extrabold text-blue-950 bg-blue-50/30">
                        {fmtKRW(c.status === "pension_finalized" ? v.accum : v.refund)}
                      </td>
                    </tr>
                  );
                })}
                {[
                  { name: "예금", rate: `연 ${curMkt.dep.toFixed(1)}%`, prin: S.dep.prin, val: S.dep.bal, tax: `-${fmtKRW(S.dep.tax)}`, profit: S.dep.netProfit, net: S.dep.bal },
                  { name: "한국주가", rate: `직전 ${fmtPct(curMkt.kr)}`, prin: S.kr.prin, val: S.kr.bal, tax: `-${fmtKRW(S.kr.tax)}`, profit: S.kr.bal - S.kr.prin + S.kr.realizedNet, net: krNetPayout },
                  { name: "미국주가", rate: `직전 ${fmtPct(curMkt.us)}`, prin: S.us.prin, val: S.us.bal, tax: `-${fmtKRW(S.us.tax)}`, profit: S.us.bal - S.us.prin + S.us.realizedNet, net: usNetPayout },
                  { name: "보유 현금", rate: "-", prin: S.cash, val: S.cash, tax: "0원", profit: 0, net: S.cash },
                ].map((r) => (
                  <tr key={r.name} className="hover:bg-slate-50">
                    <td className="py-2 px-3 font-bold text-slate-900">{r.name}</td>
                    <td className="py-2 px-3 text-slate-600">{r.rate}</td>
                    <td className="py-2 px-3 text-right text-slate-600">{fmtKRW(r.prin)}</td>
                    <td className="py-2 px-3 text-right text-slate-900">{fmtKRW(r.val)}</td>
                    <td className="py-2 px-3 text-right text-rose-600">{r.tax}</td>
                    <td className={`py-2 px-3 text-right font-bold ${r.profit >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                      {fmtSigned(r.profit)}
                    </td>
                    <td className="py-2 px-3 text-right font-extrabold text-blue-950 bg-blue-50/30">{fmtKRW(r.net)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-blue-950 text-white font-bold">
                  <td colSpan={2} className="py-2.5 px-3">주식 포함 최종 합계 (세후)</td>
                  <td className="py-2.5 px-3 text-right">{fmtKRW(S.injected)}</td>
                  <td className="py-2.5 px-3 text-right">{fmtKRW(st.confirmedTotal + st.stockTotal)}</td>
                  <td className="py-2.5 px-3 text-right text-rose-300">-{fmtKRW(krEstTax + usEstTax)}</td>
                  <td className={`py-2.5 px-3 text-right ${finalAfterTaxProfit >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                    {fmtSigned(finalAfterTaxProfit)} ({fmtPct(finalAfterTaxPct)})
                  </td>
                  <td className="py-2.5 px-3 text-right text-emerald-300 text-sm font-black bg-blue-900/80">
                    {fmtKRW(finalAfterTaxTotal)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      {/* 해지 확인 모달 */}
      {surrenderTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-extrabold text-slate-900">계약 해지 확인</h3>
              <button type="button" onClick={() => setSurrenderId(null)} className="cursor-pointer text-slate-400 hover:text-slate-700 p-1 rounded-lg">
                <X className="w-4 h-4" />
              </button>
            </div>
            {(() => {
              const v = getContractValues(surrenderTarget);
              const diff = v.refund - surrenderTarget.paid;
              return (
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-2 text-xs sm:text-sm">
                  <div className="flex justify-between"><span className="text-slate-500">가입 시점 / 금리</span><strong>{surrenderTarget.startLabel} / 연 {surrenderTarget.rate.toFixed(1)}%</strong></div>
                  <div className="flex justify-between"><span className="text-slate-500">누적 납입원금</span><strong>{fmtKRW(surrenderTarget.paid)}</strong></div>
                  <div className="flex justify-between"><span className="text-slate-500">예상 해지환급금</span><strong className="text-slate-900">{fmtKRW(v.refund)}</strong></div>
                  <div className="flex justify-between pt-2 border-t border-slate-200">
                    <span className="text-slate-500">원금 대비 손익</span>
                    <strong className={diff >= 0 ? "text-emerald-600" : "text-rose-600"}>{fmtSigned(diff)}</strong>
                  </div>
                </div>
              );
            })()}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setSurrenderId(null)} className="cursor-pointer px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold">
                취소
              </button>
              <button type="button" onClick={confirmSurrender} className="cursor-pointer px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold">
                해지 확정 및 현금 입금
              </button>
            </div>
          </div>
        </div>
      )}

      {/* A4 성적표 모달 */}
      <ReportModal
        isOpen={reportOpen}
        snapshot={reportSnapshot}
        curY={S.curY}
        curM={S.curM}
        onClose={() => setReportOpen(false)}
        onReset={handleReset}
      />
    </div>
  );
}