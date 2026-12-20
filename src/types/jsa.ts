export type CheckSheetType = 'PPE' | 'Equipment' | 'Legal';

export type LegalRules = Record<string, string[]>;

export interface LegalMatch {
  task_type: string;
  matched_reason?: string;
  required_docs: string[];
}

export interface CheckSheetItem {
  id: string;
  item: string;
  type: CheckSheetType;
  checked: boolean;
}

export interface RawCheckSheetItem {
  item: string;
  type: CheckSheetType;
}

export interface JsaAnalysisResult {
  job_title: string;
  work_summary: string;
  ppe: string[];
  equipment: string[];
  legal: LegalMatch[];
  check_sheet: CheckSheetItem[];
}

export interface HistoryRecord {
  id: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  analyzedAt: string;
  inspectorName: string;
  result: JsaAnalysisResult;
}
