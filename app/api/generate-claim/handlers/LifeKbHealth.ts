import { PDFDocument, PDFFont, rgb } from "pdf-lib";

export const fillLifeKbHealth = async (pdfDoc: PDFDocument, data: any, font: PDFFont) => {
  const pages = pdfDoc.getPages();
  
  // ⭐️ [페이지 인덱스 주의] 라이나생명 폼의 실제 시작 페이지에 맞춰 배열 인덱스를 조절하세요.
  // 다운로드 후 1페이지가 청구서가 맞다면 그대로 두시고, 안내장이라면 pages[1]로 변경하시면 됩니다.
  const firstPage = pages.length > 0 ? pages[0] : null;  // 1페이지
  const secondPage = pages.length > 1 ? pages[1] : null; // 2페이지
  const thirdPage = pages.length > 2 ? pages[2] : null;  // 3페이지
  const fourthPage = pages.length > 3 ? pages[3] : null; // 4페이지

  // ==========================================
  // ⭐️ [좌표 튜닝용] 촘촘한 모눈종이(Grid) 그리기 함수
  // ==========================================
  // const drawGrid = (page: any) => {
  //   if (!page) return;
  //   const { width, height } = page.getSize();
  //   for (let x = 0; x < width; x += 20) {
  //     page.drawLine({ start: { x, y: 0 }, end: { x, y: height }, color: rgb(0.8, 0.8, 0.8), thickness: 1 });
  //   }
  //   for (let y = 0; y < height; y += 20) {
  //     page.drawLine({ start: { x: 0, y }, end: { x: width, y }, color: rgb(0.8, 0.8, 0.8), thickness: 1 });
  //   }
  //   for (let x = 0; x < width; x += 20) {
  //     for (let y = 0; y < height; y += 20) {
  //       page.drawText(`${x},${y}`, { x: x, y: y, size: 3, font, color: rgb(1, 0, 0) });
  //     }
  //   }
  // };

  // // 튜닝 시 아래 주석을 풀고 확인하세요.
  // if (firstPage) drawGrid(firstPage);
  // if (secondPage) drawGrid(secondPage);
  // if (thirdPage) drawGrid(thirdPage);
  // if (fourthPage) drawGrid(fourthPage); 

  // ==========================================
  // 헬퍼 함수 모음 (안전장치 포함)
  // ==========================================
  const drawText = (page: any, text: string, x: number, y: number, size = 10, spacing = 0) => {
    if (!text || !page) return;
    const safeText = String(text);
    if (spacing === 0) {
      page.drawText(safeText, { x, y, size, font, color: rgb(0, 0, 0) });
      return;
    }
    let currentX = x;
    for (const char of safeText) {
      page.drawText(char, { x: currentX, y, size, font, color: rgb(0, 0, 0) });
      const charWidth = font.widthOfTextAtSize(char, size);
      currentX += charWidth + spacing; 
    }
  };

  const drawCenterText = (page: any, text: string, centerX: number, y: number, size = 10, spacing = 0) => {
    if (!text || !page) return;
    const safeText = String(text);
    const rawTextWidth = font.widthOfTextAtSize(safeText, size);
    const totalSpacing = spacing > 0 ? (safeText.length - 1) * spacing : 0;
    const totalWidth = rawTextWidth + totalSpacing;
    const startX = centerX - (totalWidth / 2);
    drawText(page, safeText, startX, y, size, spacing);
  };

  const drawCheck = (page: any, x: number, y: number, size = 12) => {
    if (!page) return;
    page.drawText("V", { x, y, size, font, color: rgb(0, 0, 0) });
  };

  // ==========================================
  // [서명 이미지 렌더링 로직]
  // ==========================================
  const sigDims = { width: 60, height: 20 };
  let insuredSignatureImg: any = null;
  let signatureImg: any = null;        

  if (data.insuredSignatureImage) {
    const base64Data = data.insuredSignatureImage.includes('base64,') 
      ? data.insuredSignatureImage.split('base64,')[1] 
      : data.insuredSignatureImage;
    insuredSignatureImg = await pdfDoc.embedPng(base64Data);
  }

  if (data.signatureImage) {
    const base64Data = data.signatureImage.includes('base64,') 
      ? data.signatureImage.split('base64,')[1] 
      : data.signatureImage;
    signatureImg = await pdfDoc.embedPng(base64Data);
  }

  // ==========================================
  // [1페이지] 보험금 청구서 작성
  // ==========================================
  if (firstPage) {
    drawText(firstPage,       data.accidentDesc, 130, 622, 9); // 사고경위
    // 1. 피보험자 인적사항
    drawText(firstPage,       data.insuredName,  130, 509, 9); // 성명
    drawText(firstPage,       data.insuredRrn,   255, 509, 9); // 주민번호
    drawText(firstPage,       data.insuredPhone, 382, 509, 9); // 연락처

    // 2. 계약의 수익자 인적사항
    drawText(firstPage,       data.beneficiaryName,  130, 495, 9); // 성명
    drawText(firstPage,       data.beneficiaryRrn,   255, 495, 9); // 주민번호
    drawText(firstPage,       data.beneficiaryPhone, 382, 495, 9); // 연락처
    drawText(firstPage,       data.beneficiaryAddress,198, 422, 9); // 주소

    // 3. 보험금 수령계좌
    drawText(firstPage,      data.bankName,        160, 408, 9); // 은행명
    drawText(firstPage,      data.accountNumber,   325, 408, 9); // 계좌번호
    drawText(firstPage,      data.beneficiaryName,  492, 408, 9); // 성명

    drawCheck(firstPage, 335, 592); // 일시금
    drawCheck(firstPage, 381, 478); // 실제소유자
    drawCheck(firstPage, 130, 422); // 주소
    drawCheck(firstPage, 130, 371); // 알림톡

    // 4. 보험금 청구 세부내용

    // 하단 날짜 및 서명
    drawText(firstPage, data.todayYear,   248, 177, 10.7);
    drawText(firstPage, data.todayMonth,  297, 177, 10.7);
    drawText(firstPage, data.todayDay,    337, 177, 10.7);

    // 수익자 서명
    drawText(firstPage, data.beneficiaryName, 100, 149, 11); 
    if (signatureImg) {
      firstPage.drawImage(signatureImg, { x: 214, y: 144, ...sigDims }); 
    }
  }

  // ==========================================
  // [2페이지] 
  // ==========================================

  if (secondPage) {
    drawCheck(secondPage, 534, 418);
    drawCheck(secondPage, 534, 336);
    drawCheck(secondPage, 534, 232);
  }
  // ==========================================
  // [3페이지] 
  // ==========================================
  if (thirdPage) {
    drawCheck(thirdPage, 534, 500);
    drawCheck(thirdPage, 534, 428);
    drawCheck(thirdPage, 534, 330);
  }
  // ==========================================
  // [4페이지]
  // ==========================================
  
  if (fourthPage) {
    drawCheck(fourthPage, 534, 672);
    drawCheck(fourthPage, 534, 579);
    drawCheck(fourthPage, 534, 355);
    drawCheck(fourthPage, 534, 311);
    drawCheck(fourthPage, 534, 235);

    // 하단 날짜 및 서명
    drawText(fourthPage, data.todayYear,  451, 213, 10.7);
    drawText(fourthPage, data.todayMonth, 508, 213, 10.7);
    drawText(fourthPage, data.todayDay,   553, 213, 10.7);

    // 피보험자 최종 서명
    drawText(fourthPage, data.insuredName, 120, 179, 10); 
    if (insuredSignatureImg) {
      fourthPage.drawImage(insuredSignatureImg, { x: 240, y: 174, ...sigDims }); 
    }

    // 수익자 최종 서명
    drawText(fourthPage, data.beneficiaryName, 120, 163, 10); 
    if (signatureImg) {
      fourthPage.drawImage(signatureImg, { x: 240, y: 158, ...sigDims }); 
    }
  }
};