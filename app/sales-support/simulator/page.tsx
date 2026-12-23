"use client";

import { useState, useCallback } from "react";
import { TrendingUp, History, Scale, PiggyBank } from "lucide-react";
import { SimulatorTab, ToastItem } from "./types";
import Tab1HistoricalSim from "./_components/Tab1HistoricalSim";
import Tab2StrategyCompare from "./_components/Tab2StrategyCompare";
import Tab3PensionSim from "./_components/Tab3PensionSim";
import { redirect } from "next/navigation";

const TABS: {
  id: SimulatorTab;
  label: string;
  shortLabel: string;
  desc: string;
  icon: typeof History;
}[] = [
  {
    id: 1,
    label: "1. 1998(IMF)~2024 이슈 시뮬레이터",
    shortLabel: "1. 역사적 이슈 시뮬",
    desc: "27년 실제 경제 위기와 금리·증시 변동을 체험하며 은퇴 자산을 운용합니다.",
    icon: History,
  },
  {
    id: 2,
    label: "2. 5년 납입 + 거치 커스텀 비교표",
    shortLabel: "2. 5년납 전략 비교",
    desc: "적금→예금 풍차돌리기, 단기납 보험, 적립식 투자의 세후 수익을 비교합니다.",
    icon: Scale,
  },
  {
    id: 3,
    label: "3. 맞춤형 연금 시뮬레이션",
    shortLabel: "3. 연금 시뮬레이션",
    desc: "납입·거치·수령 3단계와 국민연금 합산으로 65~100세 월 수령액을 설계합니다.",
    icon: PiggyBank,
  },
];
export default function SimulatorIndexPage() {
    redirect("/sales-support/simulator/historical");
}