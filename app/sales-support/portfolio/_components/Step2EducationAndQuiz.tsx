"use client";

import { useState, useMemo } from "react";
import { RotateCcw, Sparkles, Award } from "lucide-react";
import { PRESETS, PresetKey, QUIZ_DATA } from "../constants";

interface Step2Props {
  onApplyQuizPreset: (presetKey: PresetKey) => void;
  onShowToast: (msg: string) => void;
}

const SIMPLE_INTEREST_ROWS = [
  { label: "1회차", expr: "100만 × 10% × ", bold: "12/12", width: "100%", val: "10.00만 원" },
  { label: "2회차", expr: "100만 × 10% × ", bold: "11/12", width: "91.7%", val: "9.17만 원" },
  { label: "3회차", expr: "100만 × 10% × ", bold: "10/12", width: "83.3%", val: "8.33만 원" },
];

const SIMPLE_INTEREST_TAIL = [
  { label: "11회차", expr: "100만 × 10% × ", bold: "2/12", width: "16.7%", val: "1.67만 원" },
  { label: "12회차", expr: "100만 × 10% × ", bold: "1/12", width: "8.3%", val: "0.83만 원" },
];

const COMPOUND_ROWS = [
    { label: "1개월차", expr: "100.0만 × 0.833% = ", bold: "+0.83만", width: "6%", val: "누적 100.8만" },
    { label: "2개월차", expr: "200.8만 × 0.833% = ", bold: "+1.67만", width: "8%", val: "누적 202.5만" },
    { label: "3개월차", expr: "302.5만 × 0.833% = ", bold: "+2.52만", width: "10%", val: "누적 305.0만" },
];

const COMPOUND_TAIL = [
    { label: "12개월차(1년)", expr: "1,256.6만 × 0.833% = ", bold: "+10.47만", width: "18%", val: "누적 1,267.0만", highlight: false },
    { label: "60개월차(5년)", expr: "7,743.7만 × 0.833% = ", bold: "+64.53만", width: "42%", val: "누적 7,808.2만", highlight: false },
    { label: "120개월차(10년)", expr: "20,484.5만 × 0.833% = ", bold: "+170.70만", width: "100%", val: "누적 20,655.2만", highlight: true },
];

export default function Step2EducationAndQuiz({ onApplyQuizPreset, onShowToast }: Step2Props) {
    // 각 질문에서 선택한 보기 인덱스(0~3) 저장
    const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
    const [quizAnswers, setQuizAnswers] = useState<(number | null)[]>([null, null, null, null]);
  
    const selectedOptions = quizAnswers.map((optIdx, qIdx) =>
      optIdx !== null ? QUIZ_DATA[qIdx].opts[optIdx] : null
    );
    const answeredCount = selectedOptions.filter(Boolean).length;
  
    // 실시간 4글자 금융 MBTI 코드 (예: "G·O·L·D" 또는 "S·O·A·N")
    const mbtiLetters = selectedOptions.map((opt) => (opt ? opt.code : "?"));
  
    const matchedKey = useMemo<PresetKey | null>(() => {
      if (answeredCount < 4) return null;
      // 동점(1:1:1:1)일 경우 자연스럽게 균형형(balance)이 우선 선택되도록 순서 배치
      const counts: Record<PresetKey, number> = { balance: 0, stable: 0, growth: 0, retire: 0 };
      selectedOptions.forEach((opt) => {
        if (opt) counts[opt.type] += 1;
      });
  
      let best: PresetKey = "balance";
      let maxVal = -1;
      (Object.keys(counts) as PresetKey[]).forEach((k) => {
        if (counts[k] > maxVal) {
          maxVal = counts[k];
          best = k;
        }
      });
      return best;
    }, [answeredCount, selectedOptions]);
  
    const handleSelectOption = (qIdx: number, optIdx: number) => {
      setQuizAnswers((prev) => prev.map((v, i) => (i === qIdx ? optIdx : v)));
    };
  
    const handleResetQuiz = () => {
      setQuizAnswers([null, null, null, null]);
      onShowToast("성향 테스트를 초기화했습니다.");
    };
  
    const matchedProfile = matchedKey ? PRESETS[matchedKey] : null;
  
    return (
      <section id="step02" className="space-y-6 scroll-mt-6">
        <div className="space-y-1.5">
          <span className="inline-block px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-600 text-white tracking-wider">
            STEP 02
          </span>
          <h2 className="text-xl sm:text-2xl font-black text-slate-800">
            금융 핵심 원리 이해
          </h2>
          <p className="text-sm text-slate-500">
            고객님의 자산 운용 성향을 파악하고, 3대 금융권의 역할·단리/복리·세금의 차이를 쉽게 이해합니다.
          </p>
        </div>
  
        {/* 2-1. 성향 테스트 */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-slate-100">
            <div>
              <h3 className="text-base sm:text-lg font-extrabold text-slate-800">
                🎯 나의 금융 성향 테스트
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                4가지 질문에 답하면 나만의 금융 코드와 닮은 유명인 스타일, 맞춤 포트폴리오를 추천해 드립니다.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {/* 실시간 4글자 MBTI 미니 프리뷰 */}
              <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 text-white text-xs font-black tracking-widest">
                {mbtiLetters.map((ch, idx) => (
                  <span
                    key={idx}
                    className={`w-5 h-5 rounded flex items-center justify-center ${
                      ch === "?" ? "bg-slate-700 text-slate-400" : "bg-blue-600 text-white"
                    }`}
                  >
                    {ch}
                  </span>
                ))}
              </div>
              <span className="px-3 py-1.5 rounded-lg text-xs font-extrabold bg-slate-100 text-slate-600 tabular-nums">
                {answeredCount} / 4
              </span>
              <button
                type="button"
                onClick={handleResetQuiz}
                className="cursor-pointer inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-600 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" /> 다시 테스트
              </button>
            </div>
          </div>
  
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {QUIZ_DATA.map((item, qIdx) => (
              <div
                key={qIdx}
                className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col gap-3"
              >
                <div className="text-sm sm:text-base font-extrabold text-slate-800">{item.q}</div>
                <div className="flex flex-col gap-2">
                  {item.opts.map((opt, optIdx) => {
                    const isSelected = quizAnswers[qIdx] === optIdx;
                    return (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() => handleSelectOption(qIdx, optIdx)}
                        className={`cursor-pointer w-full text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm transition-all flex items-center gap-2.5 ${
                          isSelected
                            ? "border-blue-500 bg-blue-50 text-blue-700 font-extrabold ring-1 ring-blue-200"
                            : "border-slate-200 bg-white text-slate-700 font-semibold hover:border-emerald-400 hover:bg-emerald-50/50"
                        }`}
                      >
                        <span
                          className={`w-6 h-6 rounded-lg text-xs font-black flex items-center justify-center shrink-0 ${
                            isSelected ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {opt.code}
                        </span>
                        <span className="leading-snug">{opt.text}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
  
          {/* 테스트 완료 결과 박스 (금융 MBTI + 유명인 스타일) */}
        {/* 테스트 완료 결과 박스 (일러스트 뒷배경 + 가독성 그라데이션 오버레이) */}
        {matchedProfile && matchedKey && (
          <div className="relative overflow-hidden mt-5 rounded-2xl p-5 sm:p-6 bg-gradient-to-br from-slate-50 via-white to-blue-50 border-2 border-blue-200 animate-in fade-in duration-200">
            {/* ⭐️ 배경 일러스트 레이어 (파일이 존재할 때만 우측에 은은하게 표시) */}
            {matchedProfile.bgImage && !failedImages[matchedKey] && (
              <div className="absolute inset-0 pointer-events-none select-none overflow-hidden">
                <img
                  src={matchedProfile.bgImage}
                  alt={`${matchedProfile.celebrity} 스타일 배경 일러스트`}
                  onError={() =>
                    setFailedImages((prev) => ({ ...prev, [matchedKey]: true }))
                  }
                  className="absolute right-0 top-0 h-full w-full sm:w-2/3 md:w-1/2 object-cover object-center opacity-25 sm:opacity-35"
                />
                {/* 좌측 텍스트 영역 가독성 확보용 화이트 그라데이션 마스크 */}
                <div className="absolute inset-0 bg-gradient-to-r from-white via-white/90 to-white/25" />
              </div>
            )}

            {/* ⭐️ 실제 콘텐츠 영역 (배경 위로 올리기 위해 relative z-10 적용) */}
            <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
              <div className="flex-1 min-w-[260px] space-y-3">
                {/* 금융 MBTI 4글자 + 성향명 */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center px-3 py-1 rounded-xl bg-slate-900 text-amber-300 text-lg sm:text-xl font-black tracking-[0.2em] shadow-xs">
                    {mbtiLetters.join("")}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-2xl">{matchedProfile.emoji}</span>
                    <h4 className="text-lg sm:text-xl font-black text-slate-900">
                      {matchedProfile.name}
                    </h4>
                  </div>
                </div>

                {/* 선택한 4개 알파벳 각각의 의미 배지 */}
                <div className="flex flex-wrap gap-1.5">
                  {selectedOptions.map(
                    (opt, idx) =>
                      opt && (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/90 backdrop-blur-xs border border-slate-200 text-xs font-bold text-slate-700 shadow-2xs"
                        >
                          <strong className="text-blue-600 font-black">{opt.code}</strong>
                          <span className="text-slate-400">·</span>
                          <span>{opt.codeWord.replace(/^[A-Za-z]+\s*/, "")}</span>
                        </span>
                      )
                  )}
                </div>

                {/* 유명인 스타일 매칭 카드 */}
                <div className="bg-amber-50/90 backdrop-blur-xs border border-amber-200 rounded-xl p-3.5 flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                    <Award className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-black text-amber-900 flex flex-wrap items-center gap-1.5">
                      <span>닮은 유명인 스타일:</span>
                      <span className="px-2 py-0.5 rounded-md bg-amber-500 text-white text-xs font-black">
                        {matchedProfile.celebrity} 스타일
                      </span>
                      <span className="text-xs font-bold text-amber-700">
                        ({matchedProfile.celebrityTitle})
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-amber-900/80 mt-1 leading-relaxed">
                      &ldquo;{matchedProfile.celebrityQuote}&rdquo;
                    </p>
                  </div>
                </div>

                {/* 목돈 / 월납입 추천 비율 + 성향 설명 */}
                <div className="flex flex-wrap gap-2 tabular-nums">
                  <span className="px-2.5 py-1 rounded-lg text-xs font-extrabold bg-blue-100/95 text-blue-700">
                    목돈 추천: {matchedProfile.lump.join(" / ")}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg text-xs font-extrabold bg-emerald-100/95 text-emerald-700">
                    월저축 추천: {matchedProfile.monthly.join(" / ")}
                  </span>
                </div>
                <p className="text-sm text-slate-700 font-medium leading-relaxed">
                  {matchedProfile.desc}
                </p>
              </div>

              <div className="self-center">
                <button
                  type="button"
                  onClick={() => onApplyQuizPreset(matchedKey)}
                  className="cursor-pointer inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-sm px-5 py-3.5 rounded-xl shadow-md transition-colors shrink-0"
                >
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  이 성향으로 STEP 03 포트폴리오 자동 적용하기
                </button>
              </div>
            </div>
          </div>
        )}
        </div>
  
        {/* 이하 2-2. 3대 금융권 핵심 역할 비교 ~ 2-4. 세금 상식은 기존과 동일 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* 은행사 */}
        <article className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex flex-col">
          <div className="h-1 bg-blue-600" />
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <span className="text-base font-black text-blue-600">🏦 은행사</span>
            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-600">
              유동성 · 안전
            </span>
          </div>
          <ul className="p-5 space-y-3 flex-1 text-sm">
            <li>
              <span className="block text-xs font-extrabold text-slate-800 mb-0.5">1. 핵심역할</span>
              <span className="text-slate-600">비상자금 확보 및 단기 목적자금의 안전한 보관</span>
            </li>
            <li>
              <span className="block text-xs font-extrabold text-slate-800 mb-0.5">2. 권장기간</span>
              <span className="text-slate-600">단기 (1개월 ~ 2년)</span>
            </li>
            <li>
              <span className="block text-xs font-extrabold text-slate-800 mb-0.5">3. 대표상품군</span>
              <span className="text-slate-600">파킹통장, 정기예금, 정기적금, 특판 상품</span>
            </li>
            <li>
              <span className="block text-xs font-extrabold text-slate-800 mb-0.5">4. 이자방식</span>
              <span className="text-slate-600">단리 중심</span>
            </li>
            <li>
              <span className="block text-xs font-extrabold text-slate-800 mb-0.5">5. 세금</span>
              <span className="text-slate-600">이자소득세 15.4%</span>
            </li>
          </ul>
          <div className="mx-5 mb-5 p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-600">
            <strong className="block text-blue-600 mb-1">6. 유의점</strong>
            물가상승률(인플레이션) 및 이자소득세(15.4%) 반영 시 실질 구매력 하락 가능
          </div>
        </article>

        {/* 증권사 */}
        <article className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex flex-col">
          <div className="h-1 bg-emerald-600" />
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <span className="text-base font-black text-emerald-600">📈 증권사</span>
            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-600">
              수익성 · 성장
            </span>
          </div>
          <ul className="p-5 space-y-3 flex-1 text-sm">
            <li>
              <span className="block text-xs font-extrabold text-slate-800 mb-0.5">1. 핵심역할</span>
              <span className="text-slate-600">인플레이션 방어 및 중장기 적극적 자산 증식</span>
            </li>
            <li>
              <span className="block text-xs font-extrabold text-slate-800 mb-0.5">2. 권장기간</span>
              <span className="text-slate-600">중·장기 (3년 ~ 10년+)</span>
            </li>
            <li>
              <span className="block text-xs font-extrabold text-slate-800 mb-0.5">3. 대표상품군</span>
              <span className="text-slate-600">국내주식, 해외주식, 채권, ETF</span>
            </li>
            <li>
              <span className="block text-xs font-extrabold text-slate-800 mb-0.5">4. 이자방식</span>
              <span className="text-slate-600">수익 재투자 시 복리 효과</span>
            </li>
            <li>
              <span className="block text-xs font-extrabold text-slate-800 mb-0.5">5. 세금</span>
              <span className="text-slate-600">ISA 분리과세, 연금저축 과세이연, 해외주식 양도세 22%</span>
            </li>
          </ul>
          <div className="mx-5 mb-5 p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-600">
            <strong className="block text-emerald-600 mb-1">6. 유의점</strong>
            시장 변동성에 따른 원금 손실 위험 존재
          </div>
        </article>

        {/* 보험사 */}
        <article className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex flex-col">
          <div className="h-1 bg-amber-600" />
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <span className="text-base font-black text-amber-600">🛡️ 보험사</span>
            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-600">
              보장 · 연금/절세
            </span>
          </div>
          <ul className="p-5 space-y-3 flex-1 text-sm">
            <li>
              <span className="block text-xs font-extrabold text-slate-800 mb-0.5">1. 핵심역할</span>
              <span className="text-slate-600">생애 리스크 보장 및 비과세·종신 연금을 통한 안정적 노후 준비</span>
            </li>
            <li>
              <span className="block text-xs font-extrabold text-slate-800 mb-0.5">2. 권장기간</span>
              <span className="text-slate-600">장기 (5 ~ 10년 이상 / 종신)</span>
            </li>
            <li>
              <span className="block text-xs font-extrabold text-slate-800 mb-0.5">3. 대표상품군</span>
              <span className="text-slate-600">연금보험, 변액보험, 보장성 보험(실손·건강)</span>
            </li>
            <li>
              <span className="block text-xs font-extrabold text-slate-800 mb-0.5">4. 이자방식</span>
              <span className="text-slate-600">장기 유지 시 복리 · 최저보증이율</span>
            </li>
            <li>
              <span className="block text-xs font-extrabold text-slate-800 mb-0.5">5. 세금 (과세/비과세)</span>
              <span className="text-slate-600">세법 요건 충족 시 비과세 (10년 이상 유지)</span>
            </li>
          </ul>
          <div className="mx-5 mb-5 p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-600">
            <strong className="block text-amber-600 mb-1">6. 유의점</strong>
            완납 전까지 유동성이 제한됨, 완납 전 중도 해지 시 사업비 차감으로 원금 손실 가능
          </div>
        </article>
      </div>

      {/* 2-3. Card A: 월 납입 적금(단리) 원리 */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm">
        <div className="pb-3.5 mb-4 border-b border-slate-100">
          <h3 className="text-base sm:text-lg font-extrabold text-slate-800">
            적금(단리) 이자 원리
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            예시: <strong className="text-slate-700">매달 100만 원 × 12개월 · 연 10% 적금 (총 원금 1,200만 원)</strong>
          </p>
        </div>

        <div className="space-y-2.5 tabular-nums">
          {SIMPLE_INTEREST_ROWS.map((r) => (
            <div
              key={r.label}
              className="grid grid-cols-1 md:grid-cols-[110px_230px_1fr_140px] gap-2 md:gap-4 items-center bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5"
            >
              <div className="text-sm font-extrabold text-slate-800">{r.label}</div>
              <div className="text-xs sm:text-sm font-semibold text-slate-600">
                {r.expr}
                <strong className="text-slate-900">{r.bold}</strong>
              </div>
              <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                <div className="h-full bg-blue-600 rounded-full" style={{ width: r.width }} />
              </div>
              <div className="md:text-right text-sm font-black text-blue-600">{r.val}</div>
            </div>
          ))}

          <div className="text-center py-2 px-3 text-xs sm:text-sm font-bold text-slate-500 bg-white border border-dashed border-slate-300 rounded-xl">
            ⋮ (매달 은행에 머무는 기간이 1/12씩 줄어듭니다) ⋮
          </div>

          {SIMPLE_INTEREST_TAIL.map((r) => (
            <div
              key={r.label}
              className="grid grid-cols-1 md:grid-cols-[110px_230px_1fr_140px] gap-2 md:gap-4 items-center bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5"
            >
              <div className="text-sm font-extrabold text-slate-800">{r.label}</div>
              <div className="text-xs sm:text-sm font-semibold text-slate-600">
                {r.expr}
                <strong className="text-slate-900">{r.bold}</strong>
              </div>
              <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                <div className="h-full bg-blue-600 rounded-full" style={{ width: r.width }} />
              </div>
              <div className="md:text-right text-sm font-black text-blue-600">{r.val}</div>
            </div>
          ))}
        </div>

        <div className="mt-4 bg-slate-900 text-white rounded-xl p-4 sm:p-5 text-xs sm:text-sm font-bold leading-relaxed tabular-nums">
          📌 결론: 원금 1,200만원 이자 120만원을 기대하지만 → 세전 이자 총 <strong className="text-amber-300">65만 원 (체감 금리 연 5.42%)</strong>,
          <br />
          이자소득세 15.4% 차감 시 세후 <strong className="text-amber-300">54.99만 원 (실질 연 4.58%)</strong>으로 표시 금리의 절반 이하가 됩니다.
        </div>
      </div>

      {/* 2-3. Card B: 월복리 눈덩이 효과 */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm">
        <div className="pb-3.5 mb-4 border-b border-slate-100">
          <h3 className="text-base sm:text-lg font-extrabold text-slate-800">
            연 10% 복리 이자 원리
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            월 이율 = <strong className="text-slate-700">연 10% ÷ 12개월 (약 0.833%)</strong> — 매달 붙은 이자가 다음 달 원금에 합쳐집니다.
          </p>
        </div>

        <div className="space-y-2.5 tabular-nums">
          {COMPOUND_ROWS.map((r) => (
            <div
              key={r.label}
              className="grid grid-cols-1 md:grid-cols-[125px_240px_1fr_150px] gap-2 md:gap-4 items-center bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5"
            >
              <div className="text-sm font-extrabold text-slate-800">{r.label}</div>
              <div className="text-xs sm:text-sm font-semibold text-slate-600">
                {r.expr}
                <strong className="text-slate-900">{r.bold}</strong>
              </div>
              <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-amber-500 to-amber-600 rounded-full" style={{ width: r.width }} />
              </div>
              <div className="md:text-right text-sm font-black text-amber-600">{r.val}</div>
            </div>
          ))}

          <div className="text-center py-2 px-3 text-xs sm:text-sm font-bold text-slate-500 bg-white border border-dashed border-slate-300 rounded-xl">
            ⋮ (매달 이자가 원금에 합쳐져 다음 달 이자를 낳습니다) ⋮
          </div>

          {COMPOUND_TAIL.map((r) => (
            <div
              key={r.label}
              className={`grid grid-cols-1 md:grid-cols-[125px_240px_1fr_150px] gap-2 md:gap-4 items-center rounded-xl px-4 py-2.5 border ${
                r.highlight ? "bg-amber-50 border-amber-500" : "bg-slate-50 border-slate-200"
              }`}
            >
              <div className={`text-sm font-extrabold ${r.highlight ? "text-amber-700" : "text-slate-800"}`}>
                {r.label}
              </div>
              <div className="text-xs sm:text-sm font-semibold text-slate-600">
                {r.expr}
                <strong className={r.highlight ? "text-amber-700" : "text-slate-900"}>{r.bold}</strong>
              </div>
              <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-amber-500 to-amber-600 rounded-full" style={{ width: r.width }} />
              </div>
              <div className={`md:text-right font-black text-amber-600 ${r.highlight ? "text-base" : "text-sm"}`}>
                {r.val}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 bg-slate-900 text-white rounded-xl p-4 sm:p-5 text-xs sm:text-sm font-bold leading-relaxed tabular-nums">
          💡 1년에 54만원(연 10%)가 아닌 67만원, 10년 뒤 적금 <strong className="text-amber-300">1억 7,118만 원</strong>과 비교하면{" "}약 <strong className="text-amber-300">2억 655만 원!</strong> 압도적인 격차가 벌어집니다.
        </div>
      </div>

      {/* 2-4. 세금 상식 (과세 vs 비과세) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm">
        <div className="pb-3.5 mb-4 border-b border-slate-100">
          <h3 className="text-base sm:text-lg font-extrabold text-slate-800">
            내 돈을 지키는 세금 상식
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            수익 <strong className="text-slate-700">5,000만 원</strong> 발생 시 세금에 따른 실수령액 비교입니다.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 tabular-nums">
          <div className="bg-slate-50 border border-slate-300 rounded-2xl p-5 space-y-2.5">
            <div className="flex items-center justify-between">
              <strong className="text-base sm:text-lg text-slate-800">일반 과세 (15.4%)</strong>
              <span className="px-2.5 py-0.5 rounded-lg text-xs font-extrabold bg-rose-50 text-rose-600 border border-rose-200">
                세금 차감
              </span>
            </div>
            <div className="flex items-center justify-between bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm">
              <span className="text-slate-600">발생 수익</span>
              <strong className="text-slate-800">5,000만 원</strong>
            </div>
            <div className="flex items-center justify-between bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm">
              <span className="text-slate-600">이자소득세 (15.4%)</span>
              <strong className="text-rose-600">- 770만 원</strong>
            </div>
            <div className="flex items-center justify-between bg-slate-200 rounded-xl px-3.5 py-2.5 text-sm">
              <strong className="text-slate-800">실수령액</strong>
              <strong className="text-lg text-slate-900">4,230만 원</strong>
            </div>
          </div>

          <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-5 space-y-2.5">
            <div className="flex items-center justify-between">
              <strong className="text-base sm:text-lg text-emerald-700">비과세 (0%)</strong>
              <span className="px-2.5 py-0.5 rounded-lg text-xs font-extrabold bg-emerald-600 text-white">
                +154만 원 절세
              </span>
            </div>
            <div className="flex items-center justify-between bg-white border border-emerald-200 rounded-xl px-3.5 py-2.5 text-sm">
              <span className="text-slate-600">발생 수익</span>
              <strong className="text-slate-800">1,000만 원</strong>
            </div>
            <div className="flex items-center justify-between bg-white border border-emerald-200 rounded-xl px-3.5 py-2.5 text-sm">
              <span className="text-slate-600">이자소득세 (0%)</span>
              <strong className="text-emerald-600">0원</strong>
            </div>
            <div className="flex items-center justify-between bg-emerald-100 border border-emerald-300 rounded-xl px-3.5 py-2.5 text-sm">
              <strong className="text-emerald-800">실수령액</strong>
              <strong className="text-lg text-emerald-700">1,000만 원 그대로!</strong>
            </div>
          </div>
        </div>

        <div className="mt-5 bg-gradient-to-br from-amber-50 to-amber-100/70 border border-amber-400 rounded-2xl p-5 space-y-2">
          <h4 className="text-base font-extrabold text-amber-900">
            💡 비과세 혜택은 10년 이상 장기 유지 시 가능
          </h4>
          <p className="text-sm text-amber-900/90 leading-relaxed">
            이자소득세(15.4%)를 전액 면제받는 비과세 혜택은 <strong>10년 이상 장기 유지</strong>할 때 완성됩니다. 단기 예·적금 위주인 은행이나 잦은 매매 중심인 증권과 달리,{" "}
            <strong>10년 이상 장기 유지하며 비과세 복리·종신 연금 혜택을 누릴 수 있도록 설계된 금융기관은 보험사</strong>가 유일합니다.
          </p>
          <p className="text-xs text-amber-800/80">
            ※ 저축성보험 비과세는 관련 세법상 납입 한도 및 10년 이상 유지 요건 충족 시 적용되며, 비과세 요건을 충족한 보험 수익은 금융소득종합과세(연 2,000만 원 초과) 합산에서도 제외됩니다.
          </p>
        </div>
      </div>
    </section>
  );
}