import {
  DEFAULT_RULES,
  HISTORY_STORAGE_KEY,
  RULES_STORAGE_KEY,
} from '../constants/defaultRules';
import type {
  CheckSheetItem,
  CheckSheetType,
  HistoryRecord,
  JsaAnalysisResult,
  LegalMatch,
  LegalRules,
} from '../types/jsa';

export function loadStoredRules(): LegalRules {
  try {
    const raw = localStorage.getItem(RULES_STORAGE_KEY);
    if (!raw) return DEFAULT_RULES;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as LegalRules;
    }
    return DEFAULT_RULES;
  } catch {
    return DEFAULT_RULES;
  }
}

export function saveStoredRules(rules: LegalRules): void {
  localStorage.setItem(RULES_STORAGE_KEY, JSON.stringify(rules));
}

export function loadHistoryRecords(): HistoryRecord[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as HistoryRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveHistoryRecords(records: HistoryRecord[]): void {
  localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(records.slice(0, 30)));
}

function normalizeCheckSheetType(val: unknown): CheckSheetType {
  if (val === 'PPE' || val === 'Equipment' || val === 'Legal') {
    return val;
  }
  return 'Legal';
}

export async function analyzeJsaDocument(params: {
  fileBase64: string;
  mimeType: string;
  rules: LegalRules;
}): Promise<JsaAnalysisResult> {
  let response: Response;
  try {
    response = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
  } catch {
    throw new Error('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์วิเคราะห์เอกสารได้ กรุณาลองใหม่อีกครั้ง');
  }

  const rawText = await response.text();
  let payload: Record<string, unknown> = {};
  try {
    payload = rawText ? (JSON.parse(rawText) as Record<string, unknown>) : {};
  } catch {
    payload = {};
  }

  if (!response.ok) {
    throw new Error(
      typeof payload?.error === 'string'
        ? payload.error
        : `เซิร์ฟเวอร์ตอบกลับผิดพลาด (รหัส ${response.status}) กรุณาลองใหม่อีกครั้ง`
    );
  }

  const ppe = Array.isArray(payload.ppe)
    ? payload.ppe.filter((x: unknown): x is string => typeof x === 'string' && x.trim().length > 0)
    : [];

  const equipment = Array.isArray(payload.equipment)
    ? payload.equipment.filter(
        (x: unknown): x is string => typeof x === 'string' && x.trim().length > 0
      )
    : [];

  const legal: LegalMatch[] = Array.isArray(payload.legal)
    ? payload.legal
        .filter((item: unknown) => item && typeof item === 'object')
        .map((item: Record<string, unknown>) => ({
          task_type: typeof item.task_type === 'string' ? item.task_type : 'หมวดงานตามกฎหมาย',
          matched_reason: typeof item.matched_reason === 'string' ? item.matched_reason : '',
          required_docs: Array.isArray(item.required_docs)
            ? item.required_docs.filter((d): d is string => typeof d === 'string')
            : [],
        }))
    : [];

  const checkSheet: CheckSheetItem[] = Array.isArray(payload.check_sheet)
    ? payload.check_sheet
        .filter((item: unknown) => item && typeof item === 'object')
        .map((item: Record<string, unknown>, index: number) => ({
          id: `chk-${Date.now()}-${index}`,
          item: typeof item.item === 'string' ? item.item : '',
          type: normalizeCheckSheetType(item.type),
          checked: false,
        }))
        .filter((c: CheckSheetItem) => c.item.trim().length > 0)
    : [];

  return {
    job_title:
      typeof payload.job_title === 'string' && payload.job_title.trim()
        ? payload.job_title.trim()
        : 'ไม่ระบุชื่องานในเอกสาร',
    work_summary: typeof payload.work_summary === 'string' ? payload.work_summary.trim() : '',
    ppe,
    equipment,
    legal,
    check_sheet: checkSheet,
  };
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
