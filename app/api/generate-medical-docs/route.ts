import { NextRequest, NextResponse } from "next/server";
import { PDFDocument, rgb } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import fs from "fs/promises";
import path from "path";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      docMode = "both", // "both" | "consent" | "poa"
      patient,
      applicant,
      consentTypes,
      hospitalName,
      targetHospitalName,
      treatmentPeriod,
      reason,
      scope,
      signatureImage,
    } = body;

    const today = new Date();
    const yyyy = String(today.getFullYear());
    const mm = String(today.getMonth() + 1).padStart(2, "0");
    const dd = String(today.getDate()).padStart(2, "0");

    // 1. 통합 2페이지 템플릿 로드 (0: 동의서, 1: 위임장)
    const templatePath = path.join(
      process.cwd(),
      "public",
      "templates",
      "hospital_power_of_attorney.pdf"
    );
    const templateBytes = await fs.readFile(templatePath);
    const templateDoc = await PDFDocument.load(templateBytes, {
      ignoreEncryption: true,
    });

    // 2. 폰트 로드
    const fontUrl =
      "https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/nanumgothic/NanumGothic-Regular.ttf";
    const fontRes = await fetch(fontUrl);
    if (!fontRes.ok) throw new Error("폰트 다운로드 실패");
    const fontBytes = await fontRes.arrayBuffer();

    const outPdf = await PDFDocument.create();
    outPdf.registerFontkit(fontkit);
    const font = await outPdf.embedFont(fontBytes);

    // 3. 서명 이미지 임베드
    let sigImg: any = null;
    if (signatureImage && signatureImage.startsWith("data:image/png;base64,")) {
      const base64 = signatureImage.replace(/^data:image\/png;base64,/, "");
      sigImg = await outPdf.embedPng(Buffer.from(base64, "base64"));
    }

    // =========================================================================
    // 4. 1페이지: 진료기록 동의서 작성 (index 0)
    // =========================================================================
    if (docMode === "both" || docMode === "consent") {
      const [consentPage] = await outPdf.copyPages(templateDoc, [0]);
      outPdf.addPage(consentPage);

      const draw = (
        text: string,
        x: number,
        y: number,
        size = 9.5,
        maxWidth?: number
      ) => {
        if (!text) return;
        consentPage.drawText(String(text), {
          x,
          y,
          size,
          font,
          color: rgb(0, 0, 0),
          ...(maxWidth ? { maxWidth, lineHeight: size + 3.5 } : {}),
        });
      };

      // 환자 본인
      draw(patient.name, 190, 695);
      draw(patient.birth, 420, 695);
      draw(patient.phone, 225, 668); // 라벨 겹침 방지 우측 이동
      draw(patient.address, 190, 616, 9);

      // 신청인
      draw(applicant.name, 190, 580);
      draw(applicant.relation, 420, 580);
      draw(applicant.phone, 210, 555);
      draw(applicant.birth, 420, 555);
      draw(applicant.address, 190, 505, 9);

      // 동의할 사항 체크 (V 표시)
      if (consentTypes?.view) draw("V", 220, 465, 11);
      if (consentTypes?.copy) draw("V", 320, 465, 11);
      if (consentTypes?.send) draw("V", 200, 435, 11);

      // 동의 내용
      draw(hospitalName, 190, 390, 9.5);
      draw(targetHospitalName, 420, 390, 9.5);
      draw(treatmentPeriod, 190, 350);
      draw(reason, 235, 315, 9.5);
      draw(scope, 150, 278, 8.5, 370); // 헤더 아래로 하향 보정

      // 하단 신청인 성명, 날짜, 본인 서명
      draw(applicant.name, 248, 180, 9.5);
      draw(yyyy, 390, 130, 10);
      draw(mm, 454, 130, 10);
      draw(dd, 500, 130, 10);
      draw(patient.name, 410, 110, 10);
      if (sigImg) {
        consentPage.drawImage(sigImg, { x: 485, y: 100, width: 65, height: 26 });
      }
    }

    // =========================================================================
    // 5. 2페이지: 위임장 작성 (index 1)
    // =========================================================================
    if (docMode === "both" || docMode === "poa") {
      const [poaPage] = await outPdf.copyPages(templateDoc, [1]);
      outPdf.addPage(poaPage);

      const draw = (
        text: string,
        x: number,
        y: number,
        size = 9.5,
        maxWidth?: number
      ) => {
        if (!text) return;
        poaPage.drawText(String(text), {
          x,
          y,
          size,
          font,
          color: rgb(0, 0, 0),
          ...(maxWidth ? { maxWidth, lineHeight: size + 3.5 } : {}),
        });
      };

      // 수임인 (= 신청인)
      draw(applicant.name, 160, 685);
      draw(applicant.birth, 415, 685);
      draw(applicant.phone, 160, 660);
      draw(applicant.relation, 415, 660);
      draw(applicant.address, 160, 605, 9);

      // 위임인 (= 환자 본인)
      draw(patient.name, 160, 550);
      draw(patient.birth, 415, 550);
      draw(patient.phone, 160, 525);
      draw(patient.address, 160, 465, 9);

      // 하단 날짜 & 위임인 서명
      draw(yyyy, 380, 310, 10);
      draw(mm, 440, 310, 10);
      draw(dd, 480, 310, 10);
      draw(patient.name, 370, 268, 10);
      if (sigImg) {
        poaPage.drawImage(sigImg, { x: 455, y: 254, width: 65, height: 26 });
      }
    }

    const pdfBytes = await outPdf.save();

    return new NextResponse(new Uint8Array(pdfBytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename=medical_docs.pdf`,
      },
    });
  } catch (error: any) {
    console.error("❌ [동의서/위임장 PDF 생성 에러]", error);
    return NextResponse.json(
      { error: error.message || "PDF 생성 실패" },
      { status: 500 }
    );
  }
}