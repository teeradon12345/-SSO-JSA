import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, FileDown, X } from 'lucide-react';
import { AnalysisResultsPanel } from './components/AnalysisResultsPanel';
import { DocumentPreviewPanel } from './components/DocumentPreviewPanel';
import { HistoryPanel } from './components/HistoryPanel';
import { PasswordModal, RulesSettingsView } from './components/RulesSettingsModal';
import {
  analyzeJsaDocument,
  loadHistoryRecords,
  loadStoredRules,
  saveHistoryRecords,
  saveStoredRules,
} from './services/jsaService';
import type { CheckSheetType, HistoryRecord, JsaAnalysisResult, LegalRules } from './types/jsa';
import { downloadCheckSheetPdf, downloadJsaWordTemplate } from './utils/exportUtils';

type ActiveTab = 'verify' | 'history' | 'rules';

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('ไม่สามารถอ่านไฟล์จากอุปกรณ์ได้'));
    reader.readAsDataURL(file);
  });
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('verify');
  const [rules, setRules] = useState<LegalRules>(() => loadStoredRules());
  const [history, setHistory] = useState<HistoryRecord[]>(() => loadHistoryRecords());

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [activeFileName, setActiveFileName] = useState<string>('');
  const [activeRecordId, setActiveRecordId] = useState<string | null>(null);

  const [analysisResult, setAnalysisResult] = useState<JsaAnalysisResult | null>(null);
  const [inspectorName, setInspectorName] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toastError, setToastError] = useState<string | null>(null);
  const [isExportingPdf, setIsExportingPdf] = useState<boolean>(false);

  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState<boolean>(false);
  const [isRulesUnlocked, setIsRulesUnlocked] = useState<boolean>(false);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleFileSelected = useCallback(
    (file: File) => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
      const nextUrl = URL.createObjectURL(file);
      setSelectedFile(file);
      setPreviewUrl(nextUrl);
      setActiveFileName(file.name);
      setActiveRecordId(null);
      setAnalysisResult(null);
      setErrorMessage(null);
      setToastError(null);
    },
    [previewUrl]
  );

  const handleClearFile = useCallback(() => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl(null);
    setActiveFileName('');
    setActiveRecordId(null);
    setAnalysisResult(null);
    setErrorMessage(null);
  }, [previewUrl]);

  const syncRecordCheckState = useCallback(
    (updatedResult: JsaAnalysisResult, nextInspector?: string) => {
      if (!activeRecordId) return;
      setHistory((prev) => {
        const next = prev.map((rec) =>
          rec.id === activeRecordId
            ? {
                ...rec,
                inspectorName: nextInspector !== undefined ? nextInspector : rec.inspectorName,
                result: updatedResult,
              }
            : rec
        );
        saveHistoryRecords(next);
        return next;
      });
    },
    [activeRecordId]
  );

  const handleAnalyze = useCallback(async () => {
    if (!selectedFile) {
      setToastError('กรุณาอัปโหลดเอกสาร JSA ก่อนเริ่มการวิเคราะห์');
      return;
    }

    setIsAnalyzing(true);
    setErrorMessage(null);
    setToastError(null);

    try {
      const fileBase64 = await readFileAsBase64(selectedFile);
      const result = await analyzeJsaDocument({
        fileBase64,
        mimeType: selectedFile.type,
        rules,
      });

      const newRecordId = `rec-${Date.now()}`;
      const newRecord: HistoryRecord = {
        id: newRecordId,
        fileName: selectedFile.name,
        fileSize: selectedFile.size,
        mimeType: selectedFile.type,
        analyzedAt: new Date().toISOString(),
        inspectorName,
        result,
      };

      setAnalysisResult(result);
      setActiveFileName(selectedFile.name);
      setActiveRecordId(newRecordId);
      setHistory((prev) => {
        const next = [newRecord, ...prev].slice(0, 30);
        saveHistoryRecords(next);
        return next;
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'เกิดข้อผิดพลาดระหว่างการวิเคราะห์เอกสาร กรุณาลองใหม่อีกครั้ง';
      setErrorMessage(msg);
    } finally {
      setIsAnalyzing(false);
    }
  }, [selectedFile, rules, inspectorName]);

  const handleToggleCheckItem = useCallback(
    (id: string) => {
      setAnalysisResult((prev) => {
        if (!prev) return prev;
        const updated: JsaAnalysisResult = {
          ...prev,
          check_sheet: prev.check_sheet.map((item) =>
            item.id === id ? { ...item, checked: !item.checked } : item
          ),
        };
        syncRecordCheckState(updated);
        return updated;
      });
    },
    [syncRecordCheckState]
  );

  const handleToggleAllChecks = useCallback(
    (checked: boolean) => {
      setAnalysisResult((prev) => {
        if (!prev) return prev;
        const updated: JsaAnalysisResult = {
          ...prev,
          check_sheet: prev.check_sheet.map((item) => ({ ...item, checked })),
        };
        syncRecordCheckState(updated);
        return updated;
      });
    },
    [syncRecordCheckState]
  );

  const handleAddCustomCheckItem = useCallback(
    (itemText: string, type: CheckSheetType) => {
      setAnalysisResult((prev) => {
        if (!prev) return prev;
        const updated: JsaAnalysisResult = {
          ...prev,
          check_sheet: [
            ...prev.check_sheet,
            {
              id: `custom-${Date.now()}`,
              item: itemText,
              type,
              checked: false,
            },
          ],
        };
        syncRecordCheckState(updated);
        return updated;
      });
    },
    [syncRecordCheckState]
  );

  const handleInspectorNameChange = useCallback(
    (name: string) => {
      setInspectorName(name);
      if (analysisResult) {
        syncRecordCheckState(analysisResult, name);
      }
    },
    [analysisResult, syncRecordCheckState]
  );

  const handleDownloadPdf = useCallback(async () => {
    if (!analysisResult) return;
    setIsExportingPdf(true);
    try {
      await downloadCheckSheetPdf({
        result: analysisResult,
        fileName: activeFileName || 'JSA Document',
        inspectorName,
      });
    } catch (err) {
      console.error('PDF export error:', err);
      setToastError('ไม่สามารถสร้างไฟล์ PDF ได้ กรุณาลองใช้ปุ่มพิมพ์แทน');
    } finally {
      setIsExportingPdf(false);
    }
  }, [analysisResult, activeFileName, inspectorName]);

  const handleSaveRules = useCallback((nextRules: LegalRules) => {
    setRules(nextRules);
    saveStoredRules(nextRules);
  }, []);

  const handleLoadHistoryRecord = useCallback((record: HistoryRecord) => {
    setAnalysisResult(record.result);
    setActiveFileName(record.fileName);
    setInspectorName(record.inspectorName);
    setActiveRecordId(record.id);
    setErrorMessage(null);
    setActiveTab('verify');
  }, []);

  const handleDeleteHistoryRecord = useCallback(
    (id: string) => {
      setHistory((prev) => {
        const next = prev.filter((r) => r.id !== id);
        saveHistoryRecords(next);
        return next;
      });
      if (activeRecordId === id) {
        setActiveRecordId(null);
      }
    },
    [activeRecordId]
  );

  const handleClearHistory = useCallback(() => {
    setHistory([]);
    saveHistoryRecords([]);
    setActiveRecordId(null);
  }, []);

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-slate-50 text-slate-900 lg:overflow-hidden">
      {/* Top Bar Contract: Brand | Nav Links | 1 Primary Action */}
      <header className="bg-slate-900 text-white border-b border-slate-800 px-6 py-3.5 flex items-center justify-between gap-8 shrink-0 no-print">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('verify');
          }}
          className="text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0"
        >
          JSA Verification PO.6
        </a>

        <nav className="flex items-center gap-6 text-sm font-medium overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('verify')}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'verify'
                ? 'border-blue-400 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            ตรวจสอบเอกสาร
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 tabular-nums ${
              activeTab === 'history'
                ? 'border-blue-400 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            ประวัติการตรวจ ({history.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('rules')}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'rules'
                ? 'border-blue-400 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            หลักเกณฑ์ PO.6
          </button>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={downloadJsaWordTemplate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-900 bg-white hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <FileDown className="w-3.5 h-3.5 text-blue-600" />
            โหลดฟอร์ม JSA
          </button>
        </div>
      </header>

      {toastError && (
        <div
          role="alert"
          className="bg-rose-50 border-b border-rose-200 px-6 py-2.5 flex items-center justify-between gap-3 text-xs text-rose-800 shrink-0 no-print"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{toastError}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastError(null)}
            className="text-rose-600 hover:text-rose-800 p-1"
            aria-label="ปิดการแจ้งเตือน"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <main className="flex-1 p-4 lg:p-6 lg:overflow-hidden">
        <div className="max-w-[1440px] mx-auto h-full">
          {activeTab === 'verify' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:h-full items-stretch">
              <div className="lg:col-span-4 lg:h-full lg:overflow-hidden no-print">
                <DocumentPreviewPanel
                  selectedFile={selectedFile}
                  previewUrl={previewUrl}
                  isAnalyzing={isAnalyzing}
                  onFileSelected={handleFileSelected}
                  onClearFile={handleClearFile}
                  onAnalyze={handleAnalyze}
                  onValidationError={setToastError}
                />
              </div>
              <div className="lg:col-span-8 lg:h-full lg:overflow-hidden">
                <AnalysisResultsPanel
                  result={analysisResult}
                  fileName={activeFileName}
                  inspectorName={inspectorName}
                  isAnalyzing={isAnalyzing}
                  errorMessage={errorMessage}
                  isExportingPdf={isExportingPdf}
                  onInspectorNameChange={handleInspectorNameChange}
                  onToggleCheckItem={handleToggleCheckItem}
                  onToggleAllChecks={handleToggleAllChecks}
                  onAddCustomCheckItem={handleAddCustomCheckItem}
                  onDownloadPdf={handleDownloadPdf}
                  onRetryAnalyze={handleAnalyze}
                />
              </div>
            </div>
          )}

          {activeTab === 'history' && (
            <div className="h-full">
              <HistoryPanel
                records={history}
                onLoadRecord={handleLoadHistoryRecord}
                onDeleteRecord={handleDeleteHistoryRecord}
                onClearAll={handleClearHistory}
              />
            </div>
          )}

          {activeTab === 'rules' && (
            <div className="h-full">
              <RulesSettingsView
                rules={rules}
                isUnlocked={isRulesUnlocked}
                onRequestUnlock={() => setIsPasswordModalOpen(true)}
                onSaveRules={handleSaveRules}
              />
            </div>
          )}
        </div>
      </main>

      <PasswordModal
        isOpen={isPasswordModalOpen}
        onClose={() => setIsPasswordModalOpen(false)}
        onVerified={() => {
          setIsPasswordModalOpen(false);
          setIsRulesUnlocked(true);
        }}
      />
    </div>
  );
}
