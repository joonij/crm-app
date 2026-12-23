"use client";

import { Scale } from "lucide-react";
import SimulatorPageShell from "../_components/SimulatorPageShell";
import Tab2StrategyCompare from "../_components/Tab2StrategyCompare";

export default function CompareSimulatorPage() {
  return (
    <SimulatorPageShell
      activeKey="compare"
      title="5년 납입 + 거치 커스텀 비교표"
      description="적금→예금 풍차돌리기, 단기납 보험, 적립식 투자→거치 3가지 전략의 세후 수익을 비교합니다."
      icon={Scale}
      accentBg="bg-indigo-600"
    >
      {(showToast) => <Tab2StrategyCompare onShowToast={showToast} />}
    </SimulatorPageShell>
  );
}