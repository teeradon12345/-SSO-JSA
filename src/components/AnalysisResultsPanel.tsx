import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckSquare,
  Download,
  FileCheck2,
  FolderOpen,
  HardHat,
  Plus,
  Printer,
  RotateCcw,
  Scale,
  Square,
  Wrench,
} from 'lucide-react';
import type { CheckSheetType, JsaAnalysisResult } from '../types/jsa';

interface AnalysisResultsPanelProps {
  result: JsaAnalysisResult | null;
  fileName: string;
  inspectorName: string;
  isAnalyzing: boolean;
  errorMessage: string | null;
  isExportingPdf: boolean;
  onInspectorNameChange: (name: string) => void;
  onToggleCheckItem: (id: string) => void;
  onToggleAllChecks: (checked: boolean) => void;
  onAddCustomCheckItem: (item: string, type: CheckSheetType) => void;
  onDownloadPdf: () => void;
  onRetryAnalyze: () => void;
}

type FilterType = 'ALL' | CheckSheetType;

const TYPE_LABEL: Record<CheckSheetType, string> = {
  PPE: 'PPE',
  Equipment: 'เครื่องมือ',
  Legal: 'กฎหมาย',
};

export const AnalysisResultsPanel: React.FC<AnalysisResultsPanelProps> = ({
  result,
  fileName,
  inspectorName,
  isAnalyzing,
  errorMessage,
  isExportingPdf,
  onInspectorNameChange,
  onToggleCheckItem,
  onToggleAllChecks,
  onAddCustomCheckItem,
  onDownloadPdf,
  onRetryAnalyze,
}) => {
  const [activeFilter, setActiveFilter] = useState<FilterType>('ALL');
  const [newItemText, setNewItemText] = useState('');
  const [newItemType, setNewItemType] = useState<CheckSheetType>('Legal');

  const filteredCheckSheet = useMemo(() => {
    if (!result) return [];
    if (activeFilter === 'ALL') return result.check_sheet;
    return result.check_sheet.filter((item) => item.type === activeFilter);
  }, [result, activeFilter]);

  const checkedCount = useMemo(() => {
    if (!result) return 0;
    return result.check_sheet.filter((item) => item.checked).length;
  }, [result]);

  const totalCount = result?.check_sheet.length ?? 0;
  const allChecked = totalCount > 0 && checkedCount === totalCount;

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newItemText.trim();
    if (!trimmed) return;
    onAddCustomCheckItem(trimmed, newItemType);
    setNewItemText('');
  };

  return (
    <section className="bg-white border border-slate-200 rounded-xl flex flex-col h-full overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4 no-print">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-slate-900">
            ผลการวิเคราะห์ และ Check Sheet (PO.6)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 truncate">
            {result ? (
              <>
                <span>{result.job_title}</span>
                {fileName && (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span>{fileName}</span>
                  </>
                )}
              </>
            ) : (
              'ผลลัพธ์จากการอ่านเอกสาร JSA ด้วย AI เทียบกับหลักเกณฑ์กฎหมาย'
            )}
          </p>
        </div>

        {result && (
          <div className="flex items-center gap-3 shrink-0">
            <span className="text-xs font-medium text-slate-600 tabular-nums">
              ตรวจแล้ว {checkedCount}/{totalCount} รายการ
            </span>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5" />
              พิมพ์
            </button>
            <button
              type="button"
              onClick={onDownloadPdf}
              disabled={isExportingPdf || totalCount === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              {isExportingPdf ? 'กำลังสร้าง PDF...' : 'ดาวน์โหลด PDF'}
            </button>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-6 bg-slate-50/50">
        {isAnalyzing && (
          <div className="space-y-6 animate-pulse">
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <div className="h-4 w-48 bg-slate-200 rounded" />
              <div className="h-3.5 w-full bg-slate-100 rounded" />
              <div className="h-3.5 w-2/3 bg-slate-100 rounded" />
            </div>
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 h-40">
                <div className="h-4 w-40 bg-slate-200 rounded" />
                <div className="h-8 bg-slate-100 rounded" />
                <div className="h-8 bg-slate-100 rounded" />
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 h-40">
                <div className="h-4 w-44 bg-slate-200 rounded" />
                <div className="h-8 bg-slate-100 rounded" />
                <div className="h-8 bg-slate-100 rounded" />
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <div className="h-4 w-56 bg-slate-200 rounded" />
              <div className="h-10 bg-slate-100 rounded" />
              <div className="h-10 bg-slate-100 rounded" />
              <div className="h-10 bg-slate-100 rounded" />
            </div>
          </div>
        )}

        {!isAnalyzing && errorMessage && (
          <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4">
            <div className="w-12 h-12 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mb-4">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h3 className="text-base font-semibold text-slate-900 mb-1">
              ไม่สามารถวิเคราะห์เอกสารได้
            </h3>
            <p className="text-sm text-slate-600 max-w-md mb-5">{errorMessage}</p>
            <button
              type="button"
              onClick={onRetryAnalyze}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              ลองวิเคราะห์อีกครั้ง
            </button>
          </div>
        )}

        {!isAnalyzing && !errorMessage && !result && (
          <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4">
            <div className="w-14 h-14 rounded-xl bg-white border border-slate-200 text-slate-400 flex items-center justify-center mb-4">
              <FolderOpen className="w-7 h-7" />
            </div>
            <h3 className="text-base font-semibold text-slate-800 mb-1">
              ยังไม่มีข้อมูลผลการวิเคราะห์
            </h3>
            <p className="text-sm text-slate-500 max-w-md leading-relaxed">
              อัปโหลดไฟล์เอกสาร JSA ทางด้านซ้าย แล้วกดปุ่มตรวจสอบและวิเคราะห์เอกสาร
              เพื่อให้ระบบ AI แยกข้อมูล PPE เครื่องมือที่ต้องตรวจสภาพ และเอกสารตามกฎหมาย PO.6
            </p>
          </div>
        )}

        {!isAnalyzing && !errorMessage && result && (
          <div className="space-y-6">
            {/* Work Summary Banner */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 no-print">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs font-medium text-slate-500">
                    ข้อมูลงานที่ตรวจพบจากเอกสาร
                  </div>
                  <h3 className="text-base font-semibold text-slate-900">{result.job_title}</h3>
                  {result.work_summary && (
                    <p className="text-sm text-slate-600 leading-relaxed">{result.work_summary}</p>
                  )}
                </div>
                <div className="md:w-64 shrink-0">
                  <label
                    htmlFor="inspector-name-input"
                    className="block text-xs font-medium text-slate-600 mb-1.5"
                  >
                    ชื่อผู้ตรวจสอบ (สำหรับใบ PDF)
                  </label>
                  <input
                    id="inspector-name-input"
                    type="text"
                    value={inspectorName}
                    onChange={(e) => onInspectorNameChange(e.target.value)}
                    placeholder="ระบุชื่อ จป. / ผู้ตรวจสอบ"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                  />
                </div>
              </div>
            </div>

            {/* Section 1 & 2 */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 no-print">
              {/* 1. PPE */}
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2.5">
                    <HardHat className="w-4 h-4 text-amber-600 shrink-0" />
                    <h3 className="text-sm font-semibold text-slate-900">
                      1. อุปกรณ์ความปลอดภัย (PPE)
                    </h3>
                  </div>
                  <span className="text-xs text-slate-500 tabular-nums">
                    เฉพาะที่ติ๊กเลือก ({result.ppe.length})
                  </span>
                </div>

                {result.ppe.length > 0 ? (
                  <ul className="divide-y divide-slate-100">
                    {result.ppe.map((item, idx) => (
                      <li
                        key={`${item}-${idx}`}
                        className="py-2 text-sm text-slate-700 flex items-start gap-2.5"
                      >
                        <span className="text-amber-600 font-semibold tabular-nums">
                          {idx + 1}.
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-slate-400 py-4 text-center">
                    ไม่พบรายการ PPE ที่ถูกทำเครื่องหมายติ๊กเลือกในเอกสาร
                  </p>
                )}
              </div>

              {/* 2. Equipment */}
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2.5">
                    <Wrench className="w-4 h-4 text-blue-600 shrink-0" />
                    <h3 className="text-sm font-semibold text-slate-900">
                      2. เครื่องมือไฟฟ้า / เครื่องยนต์
                    </h3>
                  </div>
                  <span className="text-xs text-slate-500 tabular-nums">
                    ต้องแนบใบตรวจสภาพ ({result.equipment.length})
                  </span>
                </div>

                {result.equipment.length > 0 ? (
                  <ul className="divide-y divide-slate-100">
                    {result.equipment.map((item, idx) => (
                      <li
                        key={`${item}-${idx}`}
                        className="py-2 text-sm text-slate-700 flex items-start gap-2.5"
                      >
                        <span className="text-blue-600 font-semibold tabular-nums">
                          {idx + 1}.
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-slate-400 py-4 text-center">
                    ไม่พบเครื่องมือไฟฟ้าหรือเครื่องจักรเฉพาะทางที่ต้องแนบใบตรวจสภาพ
                  </p>
                )}
              </div>
            </div>

            {/* Section 3: Legal Docs */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 no-print">
              <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <Scale className="w-4 h-4 text-slate-700 shrink-0" />
                  <h3 className="text-sm font-semibold text-slate-900">
                    3. เอกสารที่ต้องแนบตามกฎหมาย (PO.6)
                  </h3>
                </div>
                <span className="text-xs text-slate-500 tabular-nums">
                  เข้าข่าย {result.legal.length} หมวดงาน
                </span>
              </div>

              {result.legal.length > 0 ? (
                <div className="divide-y divide-slate-200">
                  {result.legal.map((task, idx) => (
                    <div key={`${task.task_type}-${idx}`} className="py-3.5 first:pt-0 last:pb-0">
                      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
                        <h4 className="text-sm font-semibold text-slate-900">
                          หมวดงาน: {task.task_type}
                        </h4>
                        {task.matched_reason && (
                          <span className="text-xs text-slate-500">
                            อ้างอิงจากเอกสาร: {task.matched_reason}
                          </span>
                        )}
                      </div>
                      <ul className="space-y-1 pl-4 list-disc text-sm text-slate-700">
                        {task.required_docs.map((doc, dIdx) => (
                          <li key={`${doc}-${dIdx}`}>{doc}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400 py-4 text-center">
                  ไม่พบลักษณะงานที่เข้าข่ายหลักเกณฑ์กฎหมายพิเศษในชุดข้อกำหนดปัจจุบัน
                </p>
              )}
            </div>

            {/* Section 4: Check Sheet */}
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden print-only-area">
              <div className="p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <FileCheck2 className="w-4 h-4 text-emerald-600 shrink-0 no-print" />
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      4. สรุป Check Sheet สำหรับเปิด Work Permit (PO.6)
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      ชื่องาน: {result.job_title}
                      {inspectorName.trim() ? ` · ผู้ตรวจสอบ: ${inspectorName.trim()}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 no-print">
                  <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                    {(['ALL', 'PPE', 'Equipment', 'Legal'] as FilterType[]).map((tab) => {
                      const label = tab === 'ALL' ? 'ทั้งหมด' : TYPE_LABEL[tab];
                      return (
                        <button
                          key={tab}
                          type="button"
                          onClick={() => setActiveFilter(tab)}
                          className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                            activeFilter === tab
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>

                  {totalCount > 0 && (
                    <button
                      type="button"
                      onClick={() => onToggleAllChecks(!allChecked)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
                    >
                      {allChecked ? 'ล้างทั้งหมด' : 'ติ๊กทั้งหมด'}
                    </button>
                  )}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                      <th className="py-3 px-4 w-16 text-center">สถานะ</th>
                      <th className="py-3 px-4 w-28">หมวดหมู่</th>
                      <th className="py-3 px-4">รายการเอกสาร / การเตรียมการ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredCheckSheet.length > 0 ? (
                      filteredCheckSheet.map((row) => (
                        <tr
                          key={row.id}
                          onClick={() => onToggleCheckItem(row.id)}
                          className={`cursor-pointer transition-colors ${
                            row.checked ? 'bg-emerald-50/50 hover:bg-emerald-50' : 'hover:bg-slate-50'
                          }`}
                        >
                          <td className="py-3 px-4 text-center align-middle">
                            {row.checked ? (
                              <CheckSquare className="w-4 h-4 text-emerald-600 inline-block" />
                            ) : (
                              <Square className="w-4 h-4 text-slate-300 inline-block" />
                            )}
                          </td>
                          <td className="py-3 px-4 align-middle text-xs font-medium text-slate-500 whitespace-nowrap">
                            {TYPE_LABEL[row.type]}
                          </td>
                          <td
                            className={`py-3 px-4 align-middle ${
                              row.checked ? 'text-emerald-900 font-medium' : 'text-slate-800'
                            }`}
                          >
                            {row.item}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={3} className="py-8 text-center text-xs text-slate-400">
                          ไม่มีรายการตรวจสอบในหมวดหมู่นี้
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Add custom check item */}
              <form
                onSubmit={handleAddCustom}
                className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 no-print"
              >
                <select
                  value={newItemType}
                  onChange={(e) => setNewItemType(e.target.value as CheckSheetType)}
                  className="px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-white text-slate-700 focus:outline-none focus:border-blue-600"
                  aria-label="หมวดหมู่รายการเพิ่มเติม"
                >
                  <option value="Legal">กฎหมาย</option>
                  <option value="Equipment">เครื่องมือ</option>
                  <option value="PPE">PPE</option>
                </select>
                <input
                  type="text"
                  value={newItemText}
                  onChange={(e) => setNewItemText(e.target.value)}
                  placeholder="เพิ่มรายการตรวจสอบเพิ่มเติมสำหรับหน้างาน..."
                  className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:border-blue-600"
                />
                <button
                  type="submit"
                  disabled={!newItemText.trim()}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  <Plus className="w-3.5 h-3.5" />
                  เพิ่มรายการ
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
