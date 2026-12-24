"use client";

import { useState, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { decryptRegNumber } from "@/app/actions/crypto";
import {
  X,
  FileText,
  Printer,
  Share2,
  Loader2,
  Users,
  Edit3,
  Eraser,
  CheckCircle,
  UserCheck,
  Building2,
  Search,
  ChevronDown,
} from "lucide-react";

type MedicalRecordModalProps = {
  isOpen: boolean;
  onClose: () => void;
  client?: any; // 고객 상세 페이지나 청구 관리에서 선택된 고객
};

type DocMode = "both" | "consent" | "poa";

const SCOPE_PRESETS = [
  "진료기록부 사본",
  "진단서 사본",
  "수술기록 사본",
  "검사결과지(혈액·조직 등)",
  "방사선 사진(영상물 포함)",
  "입퇴원확인서",
  "처방전 사본",
];

const REASON_PRESETS = ["보험금 청구용", "타 병원 진료 참고용", "개인 보관용"];

function getDefaultTreatmentPeriod() {
    const today = new Date();
    const fiveYearsAgo = new Date(
      today.getFullYear() - 5,
      today.getMonth(),
      today.getDate()
    );
    const fmt = (d: Date) =>
      `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(
        d.getDate()
      ).padStart(2, "0")}`;
    return `${fmt(fiveYearsAgo)} ~ ${fmt(today)}`;
}

function SearchableSelect({
  options,
  value,
  onChange,
  placeholder,
  disabled,
}: {
  options: { value: string | number; label: string; disabled?: boolean }[];
  value: string | number;
  onChange: (val: any) => void;
  placeholder: string;
  disabled?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedOption = options.find((opt) => String(opt.value) === String(value));
  const filteredOptions = options.filter((opt) =>
    opt.label.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="relative w-full" ref={dropdownRef}>
      <div
        onClick={() => !disabled && setIsOpen(!isOpen)}
        className={`w-full bg-white border text-sm font-bold rounded-xl p-2.5 flex items-center justify-between transition-all shadow-sm ${
          disabled
            ? "bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed shadow-none"
            : "border-indigo-200 text-indigo-900 cursor-pointer focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-100"
        }`}
      >
        <span className="truncate">
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-gray-400 transition-transform ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </div>

      {isOpen && !disabled && (
        <div className="absolute z-50 w-full mt-2 bg-white border border-gray-200 rounded-xl shadow-xl overflow-hidden">
          <div className="p-2 border-b border-gray-100 flex items-center gap-2 bg-gray-50">
            <Search className="w-4 h-4 text-gray-400 ml-1 shrink-0" />
            <input
              type="text"
              className="w-full text-sm bg-transparent outline-none placeholder:font-normal"
              placeholder="이름 검색..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              autoFocus
            />
          </div>
          <div className="max-h-48 overflow-y-auto p-1">
            {filteredOptions.length === 0 ? (
              <div className="p-3 text-center text-xs text-gray-400">
                검색 결과가 없습니다.
              </div>
            ) : (
              filteredOptions.map((opt) => (
                <div
                  key={opt.value}
                  onClick={() => {
                    if (opt.disabled) return;
                    onChange(opt.value);
                    setIsOpen(false);
                    setSearch("");
                  }}
                  className={`px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                    opt.disabled
                      ? "bg-gray-50 text-gray-400 cursor-not-allowed"
                      : String(value) === String(opt.value)
                      ? "bg-indigo-50 text-indigo-700 font-bold cursor-pointer"
                      : "hover:bg-gray-50 text-gray-700 cursor-pointer"
                  }`}
                >
                  {opt.label}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function MedicalRecordModal({
  isOpen,
  onClose,
  client,
}: MedicalRecordModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [docMode, setDocMode] = useState<DocMode>("both");

  // 설계사 / 고객 검색용 상태 (QuickClaimModal 동일 구조)
  const [userRank, setUserRank] = useState("");
  const [branchFCs, setBranchFCs] = useState<any[]>([]);
  const [selectedFC, setSelectedFC] = useState("");
  const [clientsList, setClientsList] = useState<any[]>([]);
  const [focusedField, setFocusedField] = useState<"patient" | "applicant" | null>(null);
  const [myAgentInfo, setMyAgentInfo] = useState({
    name: "",
    birth: "",
    phone: "",
    address: "",
  });

  // 1. 환자 본인 (위임인)
  const [patient, setPatient] = useState({
    name: "",
    birth: "",
    phone: "",
    address: "",
  });

  // 2. 신청인 (수임인)
  const [applicant, setApplicant] = useState({
    name: "",
    birth: "",
    phone: "",
    relation: "대리인(보험설계사)",
    address: "",
  });

  // 3. 동의서 상세 내용
  const [consentTypes, setConsentTypes] = useState({
    view: false, // 01. 열람
    copy: true,  // 02. 사본 발급
    send: false, // 03. 다른 의료기관 전송·송부
  });
  const [hospitalName, setHospitalName] = useState("");
  const [targetHospitalName, setTargetHospitalName] = useState("");
  const [treatmentPeriod, setTreatmentPeriod] = useState(() => getDefaultTreatmentPeriod());
  const [reason, setReason] = useState("보험금 청구용");
  const [scope, setScope] = useState("진료기록부 사본, 진단서 사본");

  // 서명 패드 (환자 본인 / 위임인 공통 1회 서명)
  const sigCanvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);

  // 모바일 공유용 파일 상태
  const [readyToShareFile, setReadyToShareFile] = useState<File | null>(null);

  // 로그인한 설계사 정보 및 지점 FC 목록 로드
  useEffect(() => {
    const fetchAgentAndLookups = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data: agentData } = await supabase
        .from("agents")
        .select(
          "id, name, phone, birth_date, office_address, rank, agency_id, agencies(corporation_name, branch_name)"
        )
        .eq("auth_id", user.id)
        .single();

      if (agentData) {
        const myInfo = {
          name: agentData.name || "",
          birth: agentData.birth_date || "",
          phone: agentData.phone || "",
          address: agentData.office_address || "",
        };
        setMyAgentInfo(myInfo);

        const rank = String(agentData.rank || "").toUpperCase();
        setUserRank(rank);

        if (rank.includes("OS")) {
          const agency = Array.isArray(agentData.agencies)
            ? agentData.agencies[0]
            : agentData.agencies;
          if (agency) {
            const { data: targetAgencies } = await supabase
              .from("agencies")
              .select("id")
              .eq("corporation_name", agency.corporation_name)
              .eq("branch_name", agency.branch_name);
            if (targetAgencies && targetAgencies.length > 0) {
              const agencyIds = targetAgencies.map((a) => a.id);
              const { data: branchAgents } = await supabase
                .from("agents")
                .select("id, name, rank")
                .in("agency_id", agencyIds);
              if (branchAgents) {
                setBranchFCs(
                  branchAgents.sort((a, b) => a.name.localeCompare(b.name, "ko-KR"))
                );
                if (!client?.agent_id) setSelectedFC(String(agentData.id));
              }
            }
          }
        } else {
          if (!client?.agent_id) setSelectedFC(String(agentData.id));
        }
      }
    };
    fetchAgentAndLookups();
  }, [client]);

  // 선택된 FC의 고객 목록 로드
  useEffect(() => {
    if (!selectedFC) {
      setClientsList([]);
      return;
    }
    const fetchClients = async () => {
      const { data: myClients } = await supabase
        .from("clients")
        .select("id, name, phone, registration_number, address")
        .eq("agent_id", selectedFC)
        .order("name");
      if (myClients) setClientsList(myClients);
    };
    fetchClients();
  }, [selectedFC]);

  // 모달 열릴 때 초기값 세팅: 신청인 = 설계사 정보 기본 입력, 환자 = 전달된 고객 정보
  useEffect(() => {
    const loadDefaults = async () => {
      if (!isOpen) return;
      setReadyToShareFile(null);
      clearSignature();

      // 신청인(수임인) 기본값: 로그인한 설계사 정보 자동 입력
      setApplicant({
        name: myAgentInfo.name,
        birth: myAgentInfo.birth,
        phone: myAgentInfo.phone,
        relation: "대리인(보험설계사)",
        address: myAgentInfo.address,
      });

      if (client) {
        if (client.agent_id) {
          setSelectedFC(String(client.agent_id));
        }
        let birth = "";
        if (client.registration_number) {
          try {
            const dec = await decryptRegNumber(client.registration_number);
            if (dec) birth = dec.replace(/[^0-9]/g, "").slice(0, 6);
          } catch {
            birth = String(client.registration_number).replace(/[^0-9]/g, "").slice(0, 6);
          }
        }
        setPatient({
          name: client.name || "",
          birth,
          phone: client.phone || "",
          address: client.address || "",
        });
      } else {
        setPatient({ name: "", birth: "", phone: "", address: "" });
      }
    };
    loadDefaults();
  }, [isOpen, client, myAgentInfo]);

  // 캔버스 펜 설정
  useEffect(() => {
    const canvas = sigCanvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.strokeStyle = "#000000";
        ctx.lineWidth = 6;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
      }
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const fillMyAgentInfo = () => {
    setApplicant({
      name: myAgentInfo.name,
      birth: myAgentInfo.birth,
      phone: myAgentInfo.phone,
      relation: "대리인(보험설계사)",
      address: myAgentInfo.address,
    });
  };

  // 고객 검색 목록에서 선택 시 자동 채우기
  const handleSelectClient = async (role: "patient" | "applicant", selectedClient: any) => {
    let birth = "";
    if (selectedClient.registration_number) {
      try {
        const dec = await decryptRegNumber(selectedClient.registration_number);
        if (dec) birth = dec.replace(/[^0-9]/g, "").slice(0, 6);
      } catch {
        birth = String(selectedClient.registration_number).replace(/[^0-9]/g, "").slice(0, 6);
      }
    }

    if (role === "patient") {
      setPatient({
        name: selectedClient.name || "",
        birth,
        phone: selectedClient.phone || "",
        address: selectedClient.address || "",
      });
    } else {
      setApplicant((prev) => ({
        ...prev,
        name: selectedClient.name || "",
        birth,
        phone: selectedClient.phone || "",
        address: selectedClient.address || "",
      }));
    }
    setFocusedField(null);
  };

  // 이름/연락처 자동완성 입력 컴포넌트
  const renderClientSearchInput = (role: "patient" | "applicant", placeholderText: string) => {
    const currentValue = role === "patient" ? patient.name : applicant.name;
    const cleanNameInput = currentValue.replace(/\s+/g, "").toLowerCase();
    const cleanPhoneInput = currentValue.replace(/[^0-9]/g, "");

    const filteredClients = currentValue
      ? clientsList.filter((c) => {
          const matchName = c.name
            ? c.name.replace(/\s+/g, "").toLowerCase().includes(cleanNameInput)
            : false;
          const matchPhone =
            cleanPhoneInput && c.phone
              ? c.phone.replace(/[^0-9]/g, "").includes(cleanPhoneInput)
              : false;
          return matchName || matchPhone;
        })
      : clientsList;

    const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = e.target.value;
      if (role === "patient") setPatient((prev) => ({ ...prev, name: val }));
      else setApplicant((prev) => ({ ...prev, name: val }));
    };

    return (
      <div className="relative w-full">
        <input
          type="text"
          placeholder={placeholderText}
          value={currentValue}
          onChange={handleNameChange}
          onFocus={() => setFocusedField(role)}
          onBlur={() => setTimeout(() => setFocusedField(null), 150)}
          className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all"
        />
        {focusedField === role && filteredClients.length > 0 && (
          <ul
            className="absolute z-50 left-0 right-0 top-full mt-1 max-h-52 overflow-y-auto bg-white border border-gray-200 rounded-xl shadow-xl py-1"
            onMouseDown={(e) => e.preventDefault()}
          >
            {filteredClients.map((c) => (
              <li
                key={c.id}
                onClick={() => handleSelectClient(role, c)}
                className="px-3 py-2 text-sm font-medium text-gray-700 hover:bg-blue-50 cursor-pointer transition-colors flex items-center justify-between border-b border-gray-50 last:border-0"
              >
                <span>{c.name}</span>
                {c.phone && <span className="text-xs text-gray-400 tracking-tight">{c.phone}</span>}
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  };

  // 서명 패드 핸들러
  const getCoords = (e: React.MouseEvent | React.TouchEvent, canvas: HTMLCanvasElement) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;
    return { x: (clientX - rect.left) * scaleX, y: (clientY - rect.top) * scaleY };
  };

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    setIsDrawing(true);
    setHasSignature(true);
    const { x, y } = getCoords(e, canvas);
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.beginPath();
      ctx.moveTo(x, y);
    }
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return;
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const { x, y } = getCoords(e, canvas);
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.lineTo(x, y);
      ctx.stroke();
    }
  };

  const clearSignature = () => {
    const canvas = sigCanvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      setHasSignature(false);
    }
  };

  const toggleScopePreset = (item: string) => {
    const parts = scope
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.includes(item)) {
      setScope(parts.filter((p) => p !== item).join(", "));
    } else {
      setScope([...parts, item].join(", "));
    }
  };

  const handleGenerate = async (action: "pdf" | "mobile") => {
    if (!patient.name.trim()) return alert("환자 본인(위임인) 성명을 입력해 주세요.");
    if (!applicant.name.trim()) return alert("신청인(수임인) 성명을 입력해 주세요.");

    setIsLoading(true);
    try {
      const payload = {
        docMode,
        patient,
        applicant,
        consentTypes,
        hospitalName,
        targetHospitalName,
        treatmentPeriod,
        reason,
        scope,
        signatureImage:
          hasSignature && sigCanvasRef.current
            ? sigCanvasRef.current.toDataURL("image/png")
            : "",
      };

      const res = await fetch("/api/generate-medical-docs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new Error(
          errData?.error
            ? `PDF 생성 실패: ${errData.error}`
            : `PDF 생성 실패 (상태코드: ${res.status})`
        );
      }

      const blob = await res.blob();
      const docLabel =
        docMode === "both"
          ? "동의서_위임장"
          : docMode === "consent"
          ? "진료기록_동의서"
          : "진료기록_위임장";
      const fileName = `${patient.name}_${docLabel}.pdf`;

      if (action === "pdf") {
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = fileName;
        link.target = "_blank";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else {
        setReadyToShareFile(new File([blob], fileName, { type: "application/pdf" }));
      }
    } catch (err) {
      console.error(err);
      alert("PDF 생성 중 오류가 발생했습니다.");
    } finally {
      setIsLoading(false);
    }
  };

  const executeShare = async () => {
    if (!readyToShareFile) return;
    try {
      await navigator.share({
        title: `${patient.name} 진료기록 서류`,
        files: [readyToShareFile],
      });
    } catch (e: any) {
      if (e.name !== "AbortError") {
        alert("공유 기능이 지원되지 않는 브라우저입니다. PDF 인쇄/다운로드를 이용해 주세요.");
      }
    }
  };

  const isOS = userRank.includes("OS");

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/70 backdrop-blur-sm sm:p-4">
      <div className="relative bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl w-full max-w-4xl h-[95vh] sm:h-auto sm:max-h-[90vh] flex flex-col overflow-hidden">
        {/* 로딩 오버레이 */}
        {isLoading && (
          <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-white/90 backdrop-blur-sm">
            <Loader2 className="w-10 h-10 text-blue-600 animate-spin mb-3" />
            <p className="text-base font-black text-slate-800">서류 PDF 생성 중...</p>
          </div>
        )}

        {/* 모바일 공유 완료 화면 */}
        {readyToShareFile && (
          <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-white/95 p-6 text-center">
            <div className="bg-emerald-100 p-4 rounded-full mb-4">
              <CheckCircle className="w-12 h-12 text-emerald-600" />
            </div>
            <h3 className="text-xl font-black text-slate-800 mb-2">서류 준비 완료!</h3>
            <p className="text-sm text-slate-500 mb-6">
              카카오톡·팩스 앱 등으로 바로 전송할 수 있습니다.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 w-full max-w-xs sm:max-w-sm">
              <button
                type="button"
                onClick={executeShare}
                className="cursor-pointer w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-black flex items-center justify-center gap-2"
              >
                <Share2 className="w-5 h-5" /> 공유하기
              </button>
              <button
                type="button"
                onClick={() => {
                  setReadyToShareFile(null);
                  onClose();
                }}
                className="cursor-pointer py-3.5 px-6 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold"
              >
                닫기
              </button>
            </div>
          </div>
        )}

        {/* 헤더 */}
        <div className="flex justify-between items-center p-5 border-b border-slate-100 bg-slate-50 shrink-0">
          <div>
            <h3 className="font-black text-lg text-slate-800 flex items-center gap-2">
              <FileText className="w-5 h-5 text-blue-600" />
              진료기록 동의서 · 위임장 작성
            </h3>
            <p className="text-xs font-semibold text-slate-500 mt-0.5">
              한 번의 입력과 서명으로 법정 서식(별지 제9호의2·3서식)을 자동 생성합니다.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer p-2 text-slate-400 hover:text-rose-500 rounded-xl"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 본문 */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {/* 출력 서류 선택 */}
          <div className="grid grid-cols-3 gap-2 bg-slate-100 p-1.5 rounded-xl">
            {(
              [
                { id: "both", label: "동의서 + 위임장 (권장)" },
                { id: "consent", label: "동의서만 발급" },
                { id: "poa", label: "위임장만 발급" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDocMode(opt.id)}
                className={`cursor-pointer py-2.5 px-2 rounded-lg text-xs sm:text-sm font-extrabold transition-all ${
                  docMode === opt.id
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-slate-600 hover:bg-white/70"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* OS 권한 시 담당 FC 선택 */}
          {isOS && (
            <div className="bg-indigo-50 p-3 sm:p-4 rounded-xl border border-indigo-100 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
              <label className="text-sm font-bold text-indigo-800 whitespace-nowrap">
                담당 FC 지정
              </label>
              <div className="w-full sm:max-w-xs">
                <SearchableSelect
                  placeholder="담당 FC 선택 (고객 검색용)"
                  value={selectedFC}
                  onChange={setSelectedFC}
                  options={branchFCs.map((fc) => ({
                    value: fc.id,
                    label: `${fc.name} ${fc.rank || ""}`.trim(),
                  }))}
                />
              </div>
              {!selectedFC && (
                <span className="text-xs text-rose-500 font-bold">
                  ※ FC를 지정해야 해당 고객이 검색됩니다.
                </span>
              )}
            </div>
          )}

          {/* 1. 환자 본인(위임인) & 신청인(수임인) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* 환자 본인 (위임인) */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                <span className="text-sm font-black text-indigo-700 flex items-center gap-1.5">
                  <Users className="w-4 h-4" /> ① 환자 본인 (위임인)
                </span>
                <span className="text-[11px] font-bold text-slate-400">
                  이름·연락처 검색 가능
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {renderClientSearchInput("patient", "이름 검색 또는 직접입력")}
                <input
                  type="text"
                  placeholder="생년월일 (예: 900101)"
                  value={patient.birth}
                  onChange={(e) => setPatient({ ...patient, birth: e.target.value })}
                  className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-sm outline-none focus:border-blue-500"
                />
              </div>
              <input
                type="text"
                placeholder="연락처 (전화번호)"
                value={patient.phone}
                onChange={(e) => setPatient({ ...patient, phone: e.target.value })}
                className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-sm outline-none focus:border-blue-500"
              />
              <input
                type="text"
                placeholder="주소"
                value={patient.address}
                onChange={(e) => setPatient({ ...patient, address: e.target.value })}
                className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-sm outline-none focus:border-blue-500"
              />
            </div>

            {/* 신청인 (수임인) - 기본값 설계사 정보 자동 입력 */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                <span className="text-sm font-black text-emerald-700 flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4" /> ② 신청인 (수임인)
                </span>
                <button
                  type="button"
                  onClick={fillMyAgentInfo}
                  className="cursor-pointer text-xs font-bold px-2.5 py-1 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-800"
                >
                  내 정보(FC) 복원
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {renderClientSearchInput("applicant", "이름 검색 또는 직접입력")}
                <input
                  type="text"
                  placeholder="생년월일 (예: 880505)"
                  value={applicant.birth}
                  onChange={(e) => setApplicant({ ...applicant, birth: e.target.value })}
                  className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-sm outline-none focus:border-blue-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="연락처 (전화번호)"
                  value={applicant.phone}
                  onChange={(e) => setApplicant({ ...applicant, phone: e.target.value })}
                  className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-sm outline-none focus:border-blue-500"
                />
                <input
                  type="text"
                  placeholder="환자와의 관계"
                  value={applicant.relation}
                  onChange={(e) => setApplicant({ ...applicant, relation: e.target.value })}
                  className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-sm outline-none focus:border-blue-500"
                />
              </div>
              <input
                type="text"
                placeholder="주소"
                value={applicant.address}
                onChange={(e) => setApplicant({ ...applicant, address: e.target.value })}
                className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-sm outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* 2. 동의서 상세 내용 */}
          {docMode !== "poa" && (
            <div className="bg-blue-50/40 p-4 rounded-2xl border border-blue-200 space-y-3">
              <h4 className="text-sm font-black text-blue-900 flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-blue-600" /> ③ 동의서 발급 상세 내용
              </h4>

              <div className="flex flex-wrap gap-4 text-xs sm:text-sm font-bold text-slate-700">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentTypes.view}
                    onChange={(e) => setConsentTypes({ ...consentTypes, view: e.target.checked })}
                    className="accent-blue-600 w-4 h-4"
                  />
                  01. 열람
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentTypes.copy}
                    onChange={(e) => setConsentTypes({ ...consentTypes, copy: e.target.checked })}
                    className="accent-blue-600 w-4 h-4"
                  />
                  02. 사본 발급
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentTypes.send}
                    onChange={(e) => setConsentTypes({ ...consentTypes, send: e.target.checked })}
                    className="accent-blue-600 w-4 h-4"
                  />
                  03. 다른 의료기관 전송·송부
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="의료기관 명칭 (예: 서울대학교병원)"
                  value={hospitalName}
                  onChange={(e) => setHospitalName(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-sm outline-none focus:border-blue-500"
                />
                <input
                  type="text"
                  placeholder="진료기간 (예: 2025.01.01 ~ 2025.06.30)"
                  value={treatmentPeriod}
                  onChange={(e) => setTreatmentPeriod(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-sm outline-none focus:border-blue-500"
                />
              </div>

              {consentTypes.send && (
                <input
                  type="text"
                  placeholder="전송·송부 받을 의료기관 명칭"
                  value={targetHospitalName}
                  onChange={(e) => setTargetHospitalName(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-sm outline-none focus:border-blue-500"
                />
              )}

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-bold text-slate-600 mr-1">발급 사유:</span>
                  {REASON_PRESETS.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setReason(r)}
                      className={`cursor-pointer px-2.5 py-1 rounded-md text-xs font-bold ${
                        reason === r
                          ? "bg-blue-600 text-white"
                          : "bg-white border border-slate-200 text-slate-600"
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  placeholder="발급(전송·송부) 사유"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap gap-1.5">
                  {SCOPE_PRESETS.map((item) => {
                    const active = scope.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleScopePreset(item)}
                        className={`cursor-pointer px-2.5 py-1 rounded-md text-xs font-bold transition-colors ${
                          active
                            ? "bg-indigo-600 text-white"
                            : "bg-white border border-slate-200 text-slate-600 hover:bg-indigo-50"
                        }`}
                      >
                        {active ? "✓ " : "+ "}
                        {item}
                      </button>
                    );
                  })}
                </div>
                <input
                  type="text"
                  placeholder="발급 범위 (환자 본인 직접 기재)"
                  value={scope}
                  onChange={(e) => setScope(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-sm outline-none focus:border-blue-500"
                />
              </div>
            </div>
          )}

          {/* 3. 환자 본인(위임인) 자필 서명 */}
          <div className="bg-amber-50/50 p-4 rounded-2xl border border-amber-200 space-y-2">
            <div className="flex justify-between items-center">
              <label className="text-sm font-black text-amber-900 flex items-center gap-1.5">
                <Edit3 className="w-4 h-4" /> 환자 본인 (위임인) 자필 서명
              </label>
              <button
                type="button"
                onClick={clearSignature}
                className="cursor-pointer text-xs flex items-center gap-1 bg-white border border-slate-200 text-slate-600 px-2.5 py-1 rounded-lg hover:text-rose-600"
              >
                <Eraser className="w-3.5 h-3.5" /> 지우기
              </button>
            </div>
            <div className="relative border-2 border-dashed border-amber-300 bg-white rounded-xl overflow-hidden touch-none h-[130px]">
              {!hasSignature && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-40">
                  <p className="text-xs font-bold text-slate-500">
                    여기에 환자 본인(위임인)이 서명하면 동의서와 위임장에 동시 반영됩니다
                  </p>
                </div>
              )}
              <canvas
                ref={sigCanvasRef}
                width={600}
                height={200}
                className="w-full h-full cursor-crosshair"
                onMouseDown={startDrawing}
                onMouseMove={draw}
                onMouseUp={() => setIsDrawing(false)}
                onMouseLeave={() => setIsDrawing(false)}
                onTouchStart={startDrawing}
                onTouchMove={draw}
                onTouchEnd={() => setIsDrawing(false)}
              />
            </div>
          </div>
        </div>

        {/* 하단 버튼 */}
        <div className="p-4 sm:p-5 border-t border-slate-100 bg-white grid grid-cols-1 sm:grid-cols-2 gap-3 shrink-0">
          <button
            type="button"
            disabled={isLoading}
            onClick={() => handleGenerate("pdf")}
            className="cursor-pointer flex items-center justify-center gap-2 p-3.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-800 font-black text-sm disabled:opacity-50"
          >
            <Printer className="w-4 h-4" /> PDF 인쇄 / 다운로드
          </button>
          <button
            type="button"
            disabled={isLoading}
            onClick={() => handleGenerate("mobile")}
            className="cursor-pointer flex items-center justify-center gap-2 p-3.5 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 font-black text-sm disabled:opacity-50"
          >
            <Share2 className="w-4 h-4" /> 모바일 공유 / 전송
          </button>
        </div>
      </div>
    </div>
  );
}