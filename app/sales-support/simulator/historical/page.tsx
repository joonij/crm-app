"use client";

import { History } from "lucide-react";
import SimulatorPageShell from "../_components/SimulatorPageShell";
import Tab1HistoricalSim from "../_components/Tab1HistoricalSim";

export default function HistoricalSimulatorPage() {
  return (
    <SimulatorPageShell
      activeKey="historical"
      title="은퇴 자산 시뮬레이터"
      description="27년 실제 경제 위기와 금리·증시 변동을 체험하는 은퇴 자산 운용 시뮬레이터"
      icon={History}
      accentBg="bg-blue-600"
    >
      {(showToast) => <Tab1HistoricalSim onShowToast={showToast} />}
    </SimulatorPageShell>
  );
}