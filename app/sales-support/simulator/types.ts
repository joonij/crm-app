export type SimulatorTab = 1 | 2 | 3;

export type ContractType = "sav" | "life" | "ann";
export type ContractStatus =
  | "active"
  | "matured"
  | "surrendered"
  | "final_settled"
  | "pension_finalized";

export type GroupBKey = "dep" | "kr" | "us";

export interface MarketIssue {
  y: number;
  m: number;
  dt: string;
  tag: string;
  t: string;
  d: string;
  dep: number;
  sav: number;
  lifeR: number;
  annR: number;
  kr: number;
  us: number;
}

export interface ContractItem {
  id: string;
  num: number;
  type: ContractType;
  payYears: number;
  payMonths: number;
  startLabel: string;
  monthly: number;
  rate: number;
  paidMonths: number;
  elapsedMonths: number;
  paid: number;
  status: ContractStatus;
  finalVal: number;
  taxPaid: number;
}

export interface DepositAccount {
  bal: number;
  prin: number;
  totalBuy: number;
  midSellNet: number;
  midSellCost: number;
  finalHoldNet: number;
  finalHoldCost: number;
  netProfit: number;
  tax: number;
  autoMonthly: number;
}

export interface StockAccount {
  bal: number;
  prin: number;
  totalBuy: number;
  midSellNet: number;
  midSellCost: number;
  finalHoldNet: number;
  finalHoldCost: number;
  realizedNet: number;
  tax: number;
  autoMonthly: number;
}

export interface ReportRow {
  key: string;
  name: string;
  badge: string;
  badgeCls: string;
  prin: number;
  val: number;
  midSellNet: number;
  tax: number;
  isStock?: boolean;
  isPension?: boolean;
  isCash?: boolean;
}

export interface ReportSnapshot {
  rows: ReportRow[];
  totalPrincipal: number;
  totalRetireAsset: number;
  totalTaxAll: number;
  pensionAccumTotal: number;
  isComplete: boolean;
}

export interface SimState {
  idx: number;
  curY: number;
  curM: number;
  lastDeltaMonths: number;
  seq: Record<ContractType, number>;
  cash: number;
  injected: number;
  usDedYear: number;
  usDedLeft: number;
  annPayYears: number;
  contracts: ContractItem[];
  dep: DepositAccount;
  kr: StockAccount;
  us: StockAccount;
  inputs: Record<ContractType | GroupBKey, number>;
  autoInputs: Record<GroupBKey, number>;
  pastIssues: MarketIssue[];
  finalSettled: boolean;
  finalSnap: ReportSnapshot | null;
}

export interface ToastItem {
  id: number;
  msg: string;
  type: "info" | "ok" | "warn";
}