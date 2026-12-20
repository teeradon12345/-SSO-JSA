import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import pdfWorkerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import {
  ChevronLeft,
  ChevronRight,
  FileText,
  Image as ImageIcon,
  Loader2,
  Maximize2,
  Minimize2,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { formatFileSize } from '../services/jsaService';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface DocumentPreviewPanelProps {
  selectedFile: File | null;
  previewUrl: string | null;
  isAnalyzing: boolean;
  onFileSelected: (file: File) => void;
  onClearFile: () => void;
  onAnalyze: () => void;
  onValidationError: (msg: string) => void;
}

export const DocumentPreviewPanel: React.FC<DocumentPreviewPanelProps> = ({
  selectedFile,
  previewUrl,
  isAnalyzing,
  onFileSelected,
  onClearFile,
  onAnalyze,
  onValidationError,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [isPdfRendering, setIsPdfRendering] = useState(false);
  const [pdfPreviewError, setPdfPreviewError] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);

  const isPdf = selectedFile?.type === 'application/pdf';

  useEffect(() => {
    let cancelled = false;

    async function loadPdf() {
      if (!selectedFile || selectedFile.type !== 'application/pdf') {
        setPdfDoc(null);
        setTotalPages(0);
        setCurrentPage(1);
        setPdfPreviewError(null);
        return;
      }

      setIsPdfRendering(true);
      setPdfPreviewError(null);
      try {
        const buffer = await selectedFile.arrayBuffer();
        const doc = await pdfjsLib.getDocument({ data: new Uint8Array(buffer) }).promise;
        if (!cancelled) {
          setPdfDoc(doc);
          setTotalPages(doc.numPages);
          setCurrentPage(1);
        }
      } catch (err) {
        console.error('PDF load error:', err);
        if (!cancelled) {
          setPdfPreviewError(
            'ไม่สามารถแสดงตัวอย่างหน้า PDF ในเบราว์เซอร์ได้ แต่ยังสามารถกดวิเคราะห์เอกสารด้วย AI ได้ตามปกติ'
          );
        }
      } finally {
        if (!cancelled) {
          setIsPdfRendering(false);
        }
      }
    }

    loadPdf();
    return () => {
      cancelled = true;
    };
  }, [selectedFile]);

  useEffect(() => {
    let renderTask: pdfjsLib.RenderTask | null = null;
    let cancelled = false;

    async function renderPage() {
      if (!pdfDoc || !canvasRef.current || !containerRef.current) return;
      setIsPdfRendering(true);
      try {
        const page = await pdfDoc.getPage(currentPage);
        if (cancelled) return;

        const baseViewport = page.getViewport({ scale: 1 });
        const availableWidth = Math.max(containerRef.current.clientWidth - 16, 260);
        const scale = Math.min((availableWidth / baseViewport.width) * (isExpanded ? 1.5 : 1.25), 2.2);
        const viewport = page.getViewport({ scale });

        const canvas = canvasRef.current;
        const context = canvas.getContext('2d');
        if (!context) return;

        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);

        renderTask = page.render({ canvasContext: context, viewport, canvas });
        await renderTask.promise;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (!msg.includes('Rendering cancelled')) {
          console.error('PDF page render error:', err);
        }
      } finally {
        if (!cancelled) {
          setIsPdfRendering(false);
        }
      }
    }

    renderPage();
    return () => {
      cancelled = true;
      if (renderTask) {
        renderTask.cancel();
      }
    };
  }, [pdfDoc, currentPage, isExpanded]);

  const validateAndEmit = (file: File) => {
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'application/pdf'];
    if (!allowed.includes(file.type.toLowerCase())) {
      onValidationError('รองรับเฉพาะไฟล์เอกสาร PDF หรือรูปภาพ JPG, PNG, WebP เท่านั้น');
      return;
    }
    if (file.size > 18 * 1024 * 1024) {
      onValidationError('ขนาดไฟล์ใหญ่เกินไป กรุณาเลือกไฟล์ที่มีขนาดไม่เกิน 18 MB');
      return;
    }
    onFileSelected(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      validateAndEmit(e.dataTransfer.files[0]);
    }
  };

  return (
    <section className="bg-white border border-slate-200 rounded-xl flex flex-col h-full overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">นำเข้าเอกสาร JSA</h2>
          <p className="text-xs text-slate-500 mt-0.5">อัปโหลดไฟล์ PDF หรือภาพถ่ายฟอร์ม JSA</p>
        </div>
        {selectedFile && (
          <button
            type="button"
            onClick={onClearFile}
            disabled={isAnalyzing}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
            ล้างไฟล์
          </button>
        )}
      </div>

      <div className="p-5 flex-1 flex flex-col gap-4 overflow-y-auto">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
            isDragging
              ? 'border-blue-600 bg-blue-50/70'
              : 'border-slate-300 bg-slate-50/70 hover:border-blue-500 hover:bg-slate-50'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files.length > 0) {
                validateAndEmit(e.target.files[0]);
                e.target.value = '';
              }
            }}
          />

          {!selectedFile ? (
            <div className="py-3">
              <div className="w-11 h-11 rounded-lg bg-white border border-slate-200 flex items-center justify-center mx-auto mb-3 text-blue-600">
                <Upload className="w-5 h-5" />
              </div>
              <p className="text-sm font-medium text-slate-800">
                ลากไฟล์มาวาง หรือคลิกเพื่อเลือกไฟล์
              </p>
              <p className="text-xs text-slate-500 mt-1">
                รองรับ PDF, JPG, PNG, WebP (สูงสุด 18 MB)
              </p>
            </div>
          ) : (
            <div className="flex items-center gap-3 text-left">
              <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0 text-blue-600">
                {isPdf ? <FileText className="w-5 h-5" /> : <ImageIcon className="w-5 h-5" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900 truncate">{selectedFile.name}</p>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  {formatFileSize(selectedFile.size)}
                  <span aria-hidden="true"> · </span>
                  {isPdf ? 'PDF' : 'รูปภาพ'}
                  <span aria-hidden="true"> · </span>
                  คลิกเพื่อเปลี่ยนไฟล์
                </p>
              </div>
            </div>
          )}
        </div>

        {selectedFile && (
          <div
            ref={containerRef}
            className="border border-slate-200 rounded-xl bg-slate-50 flex flex-col overflow-hidden flex-1 min-h-[260px]"
          >
            <div className="px-3.5 py-2.5 border-b border-slate-200 bg-white flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-600">ตัวอย่างเอกสาร</span>
              <div className="flex items-center gap-2">
                {isPdf && totalPages > 1 && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage <= 1 || isPdfRendering}
                      className="p-1 rounded border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                      aria-label="หน้าก่อนหน้า"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-xs text-slate-700 px-1.5 tabular-nums">
                      {currentPage} / {totalPages}
                    </span>
                    <button
                      type="button"
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      disabled={currentPage >= totalPages || isPdfRendering}
                      className="p-1 rounded border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                      aria-label="หน้าถัดไป"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setIsExpanded((prev) => !prev)}
                  className="p-1 rounded border border-slate-200 text-slate-600 hover:bg-slate-100"
                  aria-label={isExpanded ? 'ย่อตัวอย่าง' : 'ขยายตัวอย่าง'}
                  title={isExpanded ? 'ย่อตัวอย่าง' : 'ขยายตัวอย่าง'}
                >
                  {isExpanded ? (
                    <Minimize2 className="w-3.5 h-3.5" />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            <div
              className={`relative flex-1 overflow-auto p-3 flex items-start justify-center ${
                isExpanded ? 'max-h-[540px]' : 'max-h-[360px]'
              }`}
            >
              {isPdf ? (
                pdfPreviewError ? (
                  <div className="my-auto text-center p-4 max-w-xs">
                    <FileText className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                    <p className="text-xs text-slate-600 leading-relaxed">{pdfPreviewError}</p>
                  </div>
                ) : (
                  <canvas
                    ref={canvasRef}
                    className="max-w-full h-auto rounded border border-slate-200 bg-white"
                  />
                )
              ) : (
                previewUrl && (
                  <img
                    src={previewUrl}
                    alt={`ตัวอย่างเอกสาร ${selectedFile.name}`}
                    referrerPolicy="no-referrer"
                    className="max-w-full h-auto rounded border border-slate-200 bg-white object-contain"
                  />
                )
              )}

              {isPdf && isPdfRendering && (
                <div className="absolute inset-0 bg-white/80 flex items-center justify-center">
                  <Loader2 className="w-6 h-6 text-blue-600 animate-spin" />
                </div>
              )}
            </div>
          </div>
        )}

        <div className="pt-1 mt-auto">
          <button
            type="button"
            onClick={onAnalyze}
            disabled={!selectedFile || isAnalyzing}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>กำลังวิเคราะห์เอกสารด้วย AI...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>ตรวจสอบและวิเคราะห์เอกสาร</span>
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
};
