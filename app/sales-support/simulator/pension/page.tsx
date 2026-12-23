"use client";

import { PiggyBank } from "lucide-react";
import SimulatorPageShell from "../_components/SimulatorPageShell";
import Tab3PensionSim from "../_components/Tab3PensionSim";

export default function PensionSimulatorPage() {
  return (
    <SimulatorPageShell
      activeKey="pension"
      title="맞춤형 연금 시뮬레이션"
      description="납입·거치·수령 3단계와 국민연금 합산, 물가상승률 반영으로 65~100세 월 수령액을 설계합니다."
      icon={PiggyBank}
      accentBg="bg-emerald-600"
    >
      {(showToast) => <Tab3PensionSim onShowToast={showToast} />}
    </SimulatorPageShell>
  );
}