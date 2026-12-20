import { jsPDF } from 'jspdf';
import type { CheckSheetType, JsaAnalysisResult } from '../types/jsa';

export function downloadJsaWordTemplate(): void {
  const htmlContent = `
  <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
  <head>
      <meta charset='utf-8'>
      <style>
          body { font-family: 'TH SarabunPSK', 'Sarabun', sans-serif; font-size: 16pt; }
          table { border-collapse: collapse; width: 100%; margin-top: 10px; border: 1px solid black; }
          th, td { border: 1px solid black; padding: 6px; font-size: 16pt; }
      </style>
  </head>
  <body>
      <p style="font-size: 18pt; font-weight: bold;">ชื่องาน : .....................................................................................................</p>
      <table>
          <tr>
              <td colspan="6" style="background-color: #f2f2f2; font-weight: bold;">อุปกรณ์คุ้มครองความปลอดภัยส่วนบุคคล (PPE)</td>
          </tr>
          <tr>
              <td>&#9744; ป้องกันศีรษะ</td>
              <td>&#9744; ป้องกันตา</td>
              <td>&#9744; ป้องกันหู</td>
              <td colspan="2">&#9744; เครื่องช่วยหายใจ</td>
              <td>&#9744; ชุดป้องกันฝุ่น/สารเคมี</td>
          </tr>
          <tr>
              <td>&#9744; ถุงมือหนัง/ยาง</td>
              <td>&#9744; รองเท้านิรภัย</td>
              <td colspan="2">&#9744; เข็มขัด/เชือกนิรภัย</td>
              <td colspan="2">&#9744; อื่นๆ : ..............................................</td>
          </tr>
      </table>
      <br>
      <table>
          <tr style="background-color: #f2f2f2; font-weight: bold; text-align: center;">
              <td width="20%">ขั้นตอนการทำงาน</td>
              <td width="40%">อันตราย</td>
              <td width="40%">มาตรการป้องกัน</td>
          </tr>
          <tr style="height: 50px;"><td>1.</td><td></td><td></td></tr>
          <tr style="height: 50px;"><td>2.</td><td></td><td></td></tr>
          <tr style="height: 50px;"><td>3.</td><td></td><td></td></tr>
          <tr style="height: 50px;"><td>4.</td><td></td><td></td></tr>
          <tr style="height: 50px;"><td>5.</td><td></td><td></td></tr>
          <tr style="height: 50px;"><td>6.</td><td></td><td></td></tr>
          <tr style="height: 50px;"><td>7.</td><td></td><td></td></tr>
      </table>
  </body>
  </html>
  `;

  const blob = new Blob(['\ufeff', htmlContent], { type: 'application/msword' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'JSA_Template.doc';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function wrapThaiText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  if (!text) return [''];
  let segments: string[];
  try {
    const SegmenterCtor = (Intl as unknown as { Segmenter?: new (loc: string, opts: { granularity: string }) => { segment: (s: string) => Iterable<{ segment: string }> } }).Segmenter;
    if (SegmenterCtor) {
      const segmenter = new SegmenterCtor('th', { granularity: 'word' });
      segments = Array.from(segmenter.segment(text), (s) => s.segment);
    } else {
      segments = Array.from(text);
    }
  } catch {
    segments = Array.from(text);
  }

  const lines: string[] = [];
  let current = '';

  for (const seg of segments) {
    const test = current + seg;
    if (ctx.measureText(test).width > maxWidth && current.length > 0) {
      lines.push(current.trimEnd());
      current = seg.trimStart();
    } else {
      current = test;
    }
  }
  if (current) {
    lines.push(current.trimEnd());
  }
  return lines.length > 0 ? lines : [''];
}

function getTypeLabel(type: CheckSheetType): string {
  switch (type) {
    case 'PPE':
      return 'PPE';
    case 'Equipment':
      return 'เครื่องมือ';
    case 'Legal':
      return 'กฎหมาย';
  }
}

export async function downloadCheckSheetPdf(params: {
  result: JsaAnalysisResult;
  fileName: string;
  inspectorName: string;
}): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const PAGE_W = 1240; // A4 at 150 DPI
  const PAGE_H = 1754;
  const MARGIN = 72;
  const CONTENT_W = PAGE_W - MARGIN * 2;
  const BOTTOM_LIMIT = PAGE_H - 96;

  const pages: HTMLCanvasElement[] = [];

  const createPage = (pageNum: number) => {
    const canvas = document.createElement('canvas');
    canvas.width = PAGE_W;
    canvas.height = PAGE_H;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, PAGE_W, PAGE_H);
    pages.push(canvas);

    // Top bar header
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(MARGIN, 56, CONTENT_W, 4);

    ctx.fillStyle = '#0F172A';
    ctx.font = '700 28px "Sarabun", "Plus Jakarta Sans", sans-serif';
    ctx.fillText('JSA Verification PO.6 — Work Permit Check Sheet', MARGIN, 102);

    ctx.fillStyle = '#475569';
    ctx.font = '400 18px "Sarabun", "Plus Jakarta Sans", sans-serif';
    const timestamp = new Date().toLocaleString('th-TH', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
    ctx.fillText(`วันที่พิมพ์: ${timestamp}  |  หน้า ${pageNum}`, MARGIN, 132);

    return { canvas, ctx, y: 162 };
  };

  let { ctx, y } = createPage(1);
  let pageCount = 1;

  const ensureSpace = (needed: number) => {
    if (y + needed > BOTTOM_LIMIT) {
      pageCount += 1;
      const next = createPage(pageCount);
      ctx = next.ctx;
      y = next.y;
    }
  };

  // Document Metadata Box
  ctx.fillStyle = '#F8FAFC';
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.5;

  ctx.font = '600 20px "Sarabun", "Plus Jakarta Sans", sans-serif';
  const titleLines = wrapThaiText(ctx, `ชื่องาน: ${params.result.job_title}`, CONTENT_W - 36);
  const metaHeight = 58 + titleLines.length * 28;
  ctx.fillRect(MARGIN, y, CONTENT_W, metaHeight);
  ctx.strokeRect(MARGIN, y, CONTENT_W, metaHeight);

  ctx.fillStyle = '#0F172A';
  let metaY = y + 34;
  for (const line of titleLines) {
    ctx.fillText(line, MARGIN + 18, metaY);
    metaY += 28;
  }
  ctx.fillStyle = '#475569';
  ctx.font = '400 18px "Sarabun", "Plus Jakarta Sans", sans-serif';
  const inspectorText = params.inspectorName.trim() || 'ไม่ได้ระบุ';
  ctx.fillText(
    `ไฟล์อ้างอิง: ${params.fileName}    |    ผู้ตรวจสอบ: ${inspectorText}`,
    MARGIN + 18,
    metaY + 6
  );
  y += metaHeight + 28;

  // Progress summary line
  const checkedCount = params.result.check_sheet.filter((i) => i.checked).length;
  const totalCount = params.result.check_sheet.length;
  ctx.fillStyle = '#0F172A';
  ctx.font = '700 22px "Sarabun", "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    `รายการตรวจสอบทั้งหมด (${checkedCount} / ${totalCount} รายการพร้อมเปิด Work Permit)`,
    MARGIN,
    y
  );
  y += 18;

  // Table header
  const drawTableHeader = () => {
    ensureSpace(50);
    ctx.fillStyle = '#F1F5F9';
    ctx.fillRect(MARGIN, y, CONTENT_W, 44);
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(MARGIN, y, CONTENT_W, 44);

    ctx.fillStyle = '#334155';
    ctx.font = '700 18px "Sarabun", "Plus Jakarta Sans", sans-serif';
    ctx.fillText('สถานะ', MARGIN + 18, y + 28);
    ctx.fillText('หมวด', MARGIN + 108, y + 28);
    ctx.fillText('รายการเอกสาร / การเตรียมการก่อนเปิด Work Permit', MARGIN + 225, y + 28);
    y += 44;
  };

  drawTableHeader();

  // Table rows
  for (const row of params.result.check_sheet) {
    ctx.font = '400 19px "Sarabun", "Plus Jakarta Sans", sans-serif';
    const itemLines = wrapThaiText(ctx, row.item, CONTENT_W - 250);
    const rowHeight = Math.max(46, 20 + itemLines.length * 26);

    if (y + rowHeight > BOTTOM_LIMIT) {
      pageCount += 1;
      const next = createPage(pageCount);
      ctx = next.ctx;
      y = next.y;
      drawTableHeader();
    }

    ctx.fillStyle = row.checked ? '#F0FDF4' : '#FFFFFF';
    ctx.fillRect(MARGIN, y, CONTENT_W, rowHeight);
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1;
    ctx.strokeRect(MARGIN, y, CONTENT_W, rowHeight);

    // Checkbox icon
    const boxX = MARGIN + 34;
    const boxY = y + 13;
    ctx.strokeStyle = row.checked ? '#16A34A' : '#94A3B8';
    ctx.lineWidth = 2;
    ctx.strokeRect(boxX, boxY, 20, 20);
    if (row.checked) {
      ctx.fillStyle = '#16A34A';
      ctx.fillRect(boxX, boxY, 20, 20);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(boxX + 4, boxY + 10);
      ctx.lineTo(boxX + 9, boxY + 15);
      ctx.lineTo(boxX + 16, boxY + 5);
      ctx.stroke();
    }

    // Type text
    ctx.fillStyle = '#475569';
    ctx.font = '600 17px "Sarabun", "Plus Jakarta Sans", sans-serif';
    ctx.fillText(getTypeLabel(row.type), MARGIN + 108, y + 29);

    // Item text
    ctx.fillStyle = row.checked ? '#166534' : '#0F172A';
    ctx.font = '400 19px "Sarabun", "Plus Jakarta Sans", sans-serif';
    let textY = y + 29;
    for (const line of itemLines) {
      ctx.fillText(line, MARGIN + 225, textY);
      textY += 26;
    }

    y += rowHeight;
  }

  // Signature footer block
  ensureSpace(140);
  y += 42;
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(MARGIN + 40, y + 50);
  ctx.lineTo(MARGIN + 380, y + 50);
  ctx.moveTo(PAGE_W - MARGIN - 380, y + 50);
  ctx.lineTo(PAGE_W - MARGIN - 40, y + 50);
  ctx.stroke();

  ctx.fillStyle = '#475569';
  ctx.font = '400 17px "Sarabun", "Plus Jakarta Sans", sans-serif';
  ctx.fillText('ผู้ขออนุญาตทำงาน / ผู้ควบคุมงาน', MARGIN + 90, y + 78);
  ctx.fillText('จป.วิชาชีพ / ผู้อนุญาต Work Permit (PO.6)', PAGE_W - MARGIN - 350, y + 78);

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  pages.forEach((canvas, idx) => {
    if (idx > 0) doc.addPage();
    const imgData = canvas.toDataURL('image/png');
    doc.addImage(imgData, 'PNG', 0, 0, 210, 297);
  });

  doc.save('PO6_Work_Permit_Check_Sheet.pdf');
}
