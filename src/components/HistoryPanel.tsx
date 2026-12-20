import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Clock, Search, Trash2 } from 'lucide-react';
import type { HistoryRecord } from '../types/jsa';

interface HistoryPanelProps {
  records: HistoryRecord[];
  onLoadRecord: (record: HistoryRecord) => void;
  onDeleteRecord: (id: string) => void;
  onClearAll: () => void;
}

export const HistoryPanel: React.FC<HistoryPanelProps> = ({
  records,
  onLoadRecord,
  onDeleteRecord,
  onClearAll,
}) => {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return records;
    return records.filter(
      (rec) =>
        rec.fileName.toLowerCase().includes(q) ||
        rec.result.job_title.toLowerCase().includes(q) ||
        rec.inspectorName.toLowerCase().includes(q)
    );
  }, [records, query]);

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col h-full">
      <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <Clock className="w-5 h-5 text-blue-600 shrink-0" />
          <div>
            <h2 className="text-base font-semibold text-slate-900">ประวัติการตรวจสอบเอกสาร JSA</h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              บันทึกในเครื่องทั้งหมด {records.length} รายการ
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ค้นหาชื่องาน หรือชื่อไฟล์..."
              className="pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-800 focus:outline-none focus:border-blue-600 w-56"
            />
          </div>
          {records.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="px-3 py-1.5 text-xs font-medium text-rose-600 border border-rose-200 hover:bg-rose-50 rounded-lg whitespace-nowrap"
            >
              ล้างประวัติทั้งหมด
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto bg-slate-50/40">
        {filtered.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-14 px-4">
            <p className="text-sm font-medium text-slate-700">
              {records.length === 0 ? 'ยังไม่มีประวัติการตรวจสอบเอกสาร' : 'ไม่พบรายการที่ตรงกับคำค้นหา'}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              เมื่อวิเคราะห์เอกสาร JSA ด้วย AI ผลตรวจและสถานะ Check Sheet จะถูกเก็บไว้ที่นี่โดยอัตโนมัติ
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse bg-white">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-5">ชื่องาน / ไฟล์เอกสาร</th>
                  <th className="py-3 px-4">หมวดกฎหมายที่เข้าข่าย</th>
                  <th className="py-3 px-4">Check Sheet</th>
                  <th className="py-3 px-4">เวลาที่ตรวจ</th>
                  <th className="py-3 px-5 text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((rec) => {
                  const done = rec.result.check_sheet.filter((i) => i.checked).length;
                  const total = rec.result.check_sheet.length;
                  const legalNames = rec.result.legal.map((l) => l.task_type).join(', ') || 'ไม่มี';
                  return (
                    <tr key={rec.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3.5 px-5 max-w-xs">
                        <div className="font-medium text-slate-900 truncate">{rec.result.job_title}</div>
                        <div className="text-xs text-slate-500 truncate mt-0.5">{rec.fileName}</div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 max-w-xs truncate">
                        {legalNames}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-medium text-slate-700 tabular-nums whitespace-nowrap">
                        {done} / {total} รายการ
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {new Date(rec.analyzedAt).toLocaleString('th-TH', {
                          dateStyle: 'short',
                          timeStyle: 'short',
                        })}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onLoadRecord(rec)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                          >
                            เปิดดูผลตรวจ
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteRecord(rec.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg"
                            aria-label="ลบประวัติรายการนี้"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
