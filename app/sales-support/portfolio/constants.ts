export type SectorKey = "bank" | "sec" | "ins";
export type PresetKey = "balance" | "stable" | "growth" | "retire";
export type PlanStatus = "keep" | "adj" | "new";

export interface AssetItem {
  id: string;
  name: string;
  lump: number;
  monthly: number;
  custom: boolean;
}

export type PortfolioAssets = Record<SectorKey, AssetItem[]>;

export interface RatioSet {
  bank: number;
  sec: number;
  ins: number;
}

export interface PresetConfig {
    name: string;
    label: string;
    emoji: string;
    baseCode: string;
    celebrity: string;
    celebrityTitle: string;
    celebrityQuote: string;
    bgImage: string;
    lump: [number, number, number];
    monthly: [number, number, number];
    desc: string;
  }

export interface QuizOption {
    type: PresetKey;
    code: string;      // MBTI용 알파벳 1글자
    codeWord: string;  // 알파벳 약자 풀이
    text: string;
}


export const EMPTY_ASSETS: PortfolioAssets = {
  bank: [
    { id: "b1", name: "입출금·파킹통장", lump: 0, monthly: 0, custom: false },
    { id: "b2", name: "정기예금", lump: 0, monthly: 0, custom: false },
    { id: "b3", name: "정기적금", lump: 0, monthly: 0, custom: false },
    { id: "b4", name: "청약·기타 예적금", lump: 0, monthly: 0, custom: false },
  ],
  sec: [
    { id: "s1", name: "국내주식", lump: 0, monthly: 0, custom: false },
    { id: "s2", name: "해외주식", lump: 0, monthly: 0, custom: false },
    { id: "s3", name: "채권", lump: 0, monthly: 0, custom: false },
    { id: "s4", name: "CMA·ISA", lump: 0, monthly: 0, custom: false },
  ],
  ins: [
    { id: "i1", name: "저축성보험", lump: 0, monthly: 0, custom: false },
    { id: "i2", name: "연금보험", lump: 0, monthly: 0, custom: false },
    { id: "i3", name: "변액보험", lump: 0, monthly: 0, custom: false },
    { id: "i4", name: "단기납·종신", lump: 0, monthly: 0, custom: false },
  ],
};

export const SAMPLE_ASSETS: PortfolioAssets = {
  bank: [
    { id: "b1", name: "입출금·파킹통장", lump: 2000, monthly: 0, custom: false },
    { id: "b2", name: "정기예금", lump: 5000, monthly: 0, custom: false },
    { id: "b3", name: "정기적금", lump: 0, monthly: 100, custom: false },
    { id: "b4", name: "청약·기타 예적금", lump: 600, monthly: 10, custom: false },
  ],
  sec: [
    { id: "s1", name: "국내주식", lump: 1500, monthly: 0, custom: false },
    { id: "s2", name: "해외주식", lump: 1000, monthly: 50, custom: false },
    { id: "s3", name: "채권", lump: 0, monthly: 0, custom: false },
    { id: "s4", name: "CMA·ISA", lump: 500, monthly: 30, custom: false },
  ],
  ins: [
    { id: "i1", name: "저축성보험", lump: 0, monthly: 0, custom: false },
    { id: "i2", name: "연금보험", lump: 800, monthly: 30, custom: false },
    { id: "i3", name: "변액보험", lump: 0, monthly: 0, custom: false },
    { id: "i4", name: "단기납·종신", lump: 600, monthly: 30, custom: false },
  ],
};

export const PRESETS: Record<PresetKey, PresetConfig> = {
    stable: {
      name: "안정형 투자자",
      label: "안정형 (목돈 35/20/45 · 월납 25/25/50)",
      emoji: "🛡️",
      baseCode: "SAFE",
      celebrity: "워런 버핏",
      celebrityTitle: "원금 사수 제1원칙의 전설",
      celebrityQuote: "투자 제1원칙은 절대 돈을 잃지 않는 것! 안전마진이 확실한 곳에만 차곡차곡 지키는 스타일입니다.",
      bgImage: "/images/portfolio/stable.png",
      lump: [35, 20, 45],
      monthly: [45, 20, 35],
      desc: "원금 보존과 든든한 노후 안전망을 최우선으로 생각하는 스타일입니다. 은행 비상자금을 넉넉히 확보하면서 기회와 연금 자산 비중을 높여 안정적으로 자산을 지키는 전략이 잘 어울립니다.",
    },
    balance: {
      name: "균형형 투자자",
      label: "균형형 (목돈 20/40/40 · 월납 15/40/45)",
      emoji: "⚖️",
      baseCode: "GOLD",
      celebrity: "빌 게이츠",
      celebrityTitle: "글로벌 분산투자의 교과서",
      celebrityQuote: "계란을 한 바구니에 담지 않고, 안전자산과 성장자산·노후자산을 체계적으로 분산하는 스타일입니다.",
      bgImage: "/images/portfolio/balance.png",
      lump: [20, 40, 40],
      monthly: [20, 40, 40],
      desc: "안정성과 수익성, 노후 준비의 황금 밸런스를 추구하는 스타일입니다. 필수 비상금만 은행에 두고 분산 투자와 비과세 연금을 균형 있게 키우는 전략을 추천합니다.",
    },
    growth: {
      name: "성장형 투자자",
      label: "성장형 (목돈 15/50/35 · 월납 10/55/35)",
      emoji: "🚀",
      baseCode: "RICH",
      celebrity: "일론 머스크",
      celebrityTitle: "혁신과 고수익에 베팅하는 승부사",
      celebrityQuote: "하락장은 곧 세일 기간! 인플레이션을 압도하는 미래 성장성에 과감히 투자하는 스타일입니다.",
      bgImage: "/images/portfolio/growth.png",
      lump: [20, 50, 30],
      monthly: [15, 50, 35],
      desc: "인플레이션을 이기는 적극적인 자산 증식을 선호하면서도 확실한 노후 기반을 챙기는 스타일입니다. 복리로 수익을 키우고 든든한 안전판을 구축합니다.",
    },
    retire: {
        name: "은퇴·연금집중형 투자자",
        label: "은퇴·연금집중형 (목돈 15/30/55 · 월납 10/30/60)",
        emoji: "🏖️",
        baseCode: "PLAN",
        celebrity: "마이클 조던",
        celebrityTitle: "은퇴 후가 더 화려한 '평생 연금'의 전설",
        celebrityQuote: "현역 은퇴 후에도 매년 꼬박꼬박 들어오는 로열티처럼, 평생 마르지 않는 파이프라인을 완성하는 스타일입니다.",
        bgImage: "/images/portfolio/retire.png",
        lump: [15, 30, 55],
        monthly: [15, 25, 60],
        desc: "은퇴 후 평생 마르지 않는 현금흐름과 비과세 혜택을 최우선으로 여기는 스타일입니다. 장기 비과세·종신 연금 비중을 강화해 흔들리지 않는 노후를 준비하는 전략을 추천합니다.",
      },
  };

export const QUIZ_DATA: { q: string; opts: QuizOption[] }[] = [
    {
      q: "Q1. 💰 여유자금 1,000만 원이 생겼을 때 가장 먼저 드는 생각은?",
      opts: [
        { type: "stable", code: "S", codeWord: "Safe 안전보관", text: "원금 손실 없는 안전한 은행에 보관한다." },
        { type: "balance", code: "G", codeWord: "Grid 분산배치", text: "예금과 주식·연금 등에 골고루 분산해 둔다." },
        { type: "growth", code: "R", codeWord: "Rush 공격투자", text: "성장성 높은 주식·펀드로 공격적 투자에 도전한다." },
        { type: "retire", code: "P", codeWord: "Prepare 미래준비", text: "지금이 아닌 안정적인 미래를 위해 투자한다." },
      ],
    },
    {
      q: "Q2. 📉 투자한 자산이 일시적으로 -15% 하락했을 때 나의 반응은?",
      opts: [
        { type: "retire", code: "L", codeWord: "Lock 원금사수", text: '"내 원금이 중요하지" 일정 금액 보증해주는 상품을 찾는다.' },
        { type: "stable", code: "A", codeWord: "Alert 위험경계", text: "매일매일 확인하며 더 떨어지기 전에 매도를 고민한다." },
        { type: "balance", code: "O", codeWord: "Okay 우량신뢰", text: "불안하지만 우량 자산이라 믿고 회복을 기다린다." },
        { type: "growth", code: "I", codeWord: "In 저가매수", text: '"싸게 살 기회!" 추가 매수를 진행한다.' },
      ],
    },
    {
      q: "Q3. 🎯 금융 상품을 고를 때 가장 중요하게 생각하는 기준은?",
      opts: [
        { type: "growth", code: "C", codeWord: "Climb 고수익", text: "빠르게 5년안에 크게 이기는 높은 수익률" },
        { type: "stable", code: "F", codeWord: "Free 원금보장", text: "위험성 0, 언제든 꺼내 쓸 수 있는 원금 보장" },
        { type: "retire", code: "A", codeWord: "Always 평생월급", text: "당장의 수익보다 안정적인 장기 투자로 평생 보장받는 현금흐름" },
        { type: "balance", code: "L", codeWord: "Level 황금균형", text: "수익성·안정성·절세 혜택의 고른 균형" },
      ],
    },
    {
      q: "Q4. 🏖️ 은퇴 후 나의 노후 자금, 어떤 스타일이 가장 끌리나요?",
      opts: [
        { type: "stable", code: "E", codeWord: "Easy 확정이자", text: "부족하더라도 안전한 은행 투자로 차분하게 확정된 이자받기" },
        { type: "retire", code: "N", codeWord: "Now 미리준비", text: "노후 자금은 미리미리 준비. 은퇴생활 즐기기" },
        { type: "growth", code: "H", codeWord: "High 풍성노후", text: "풍성한 노후를 위해 끝까지 꾸준한 투자로 넉넉하게 노후생활" },
        { type: "balance", code: "D", codeWord: "Divide 분산관리", text: "복잡하지만 여러 곳에 골고루 나눠서 관리하기" },
      ],
    },
];

export const cloneAssets = (src: PortfolioAssets): PortfolioAssets => ({
  bank: src.bank.map((x) => ({ ...x })),
  sec: src.sec.map((x) => ({ ...x })),
  ins: src.ins.map((x) => ({ ...x })),
});

export const fmtNum = (n: number) => Math.round(Number(n) || 0).toLocaleString("ko-KR");

export const fmtKrLong = (man: number) => {
  const v = Math.round(Number(man) || 0);
  if (v <= 0) return "0만원";
  const eok = Math.floor(v / 10000);
  const rem = v % 10000;
  if (eok > 0 && rem > 0) return `${eok}억 ${rem.toLocaleString("ko-KR")}만원`;
  if (eok > 0) return `${eok}억원`;
  return `${rem.toLocaleString("ko-KR")}만원`;
};

export const fmtKrShort = (man: number) => {
  const v = Math.round(Number(man) || 0);
  if (v <= 0) return "0만원";
  if (v >= 10000) return `${(v / 10000).toFixed(2)}억`;
  return `${v.toLocaleString("ko-KR")}만`;
};