import React, { useEffect, useState } from 'react';
import { Code2, Lock, Plus, RotateCcw, Scale, TableProperties, Trash2, X } from 'lucide-react';
import { DEFAULT_RULES } from '../constants/defaultRules';
import type { LegalRules } from '../types/jsa';

interface PasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  onVerified: () => void;
}

export const PasswordModal: React.FC<PasswordModalProps> = ({ isOpen, onClose, onVerified }) => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setPassword('');
      setError('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === '666666') {
      onVerified();
    } else {
      setError('รหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง');
      setPassword('');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-pwd-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-sm p-6 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h3 id="admin-pwd-title" className="text-base font-semibold text-slate-900">
                ยืนยันสิทธิ์ผู้ดูแลระบบ
              </h3>
              <p className="text-xs text-slate-500">เพื่อแก้ไขหลักเกณฑ์กฎหมาย PO.6</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="admin-password-input" className="block text-xs font-medium text-slate-600 mb-1.5">
              รหัสผ่าน Admin
            </label>
            <input
              id="admin-password-input"
              type="password"
              autoFocus
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError('');
              }}
              placeholder="••••••"
              className="w-full text-center tracking-[0.4em] font-mono font-semibold text-base px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
            />
            {error && <p className="text-xs text-rose-600 mt-1.5">{error}</p>}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
            >
              ยืนยันรหัส
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface RulesSettingsPanelProps {
  rules: LegalRules;
  isUnlocked: boolean;
  onRequestUnlock: () => void;
  onSaveRules: (nextRules: LegalRules) => void;
}

export const RulesSettingsView: React.FC<RulesSettingsPanelProps> = ({
  rules,
  isUnlocked,
  onRequestUnlock,
  onSaveRules,
}) => {
  const [mode, setMode] = useState<'visual' | 'json'>('visual');
  const [draftRules, setDraftRules] = useState<LegalRules>(rules);
  const [jsonText, setJsonText] = useState<string>(JSON.stringify(rules, null, 2));
  const [jsonError, setJsonError] = useState<string>('');
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newDocInputs, setNewDocInputs] = useState<Record<string, string>>({});
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setDraftRules(rules);
    setJsonText(JSON.stringify(rules, null, 2));
    setJsonError('');
  }, [rules]);

  const switchMode = (nextMode: 'visual' | 'json') => {
    if (nextMode === 'json') {
      setJsonText(JSON.stringify(draftRules, null, 2));
      setJsonError('');
      setMode('json');
    } else {
      try {
        const parsed = JSON.parse(jsonText);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          setJsonError('JSON ต้องเป็น Object ที่มีชื่อหมวดงานเป็น Key และ Array ของเอกสารเป็น Value');
          return;
        }
        setDraftRules(parsed as LegalRules);
        setJsonError('');
        setMode('visual');
      } catch {
        setJsonError('รูปแบบ JSON ไม่ถูกต้อง กรุณาตรวจสอบเครื่องหมายคำพูดหรือวงเล็บก่อนสลับโหมด');
      }
    }
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCategoryName.trim();
    if (!trimmed || draftRules[trimmed]) return;
    setDraftRules({ ...draftRules, [trimmed]: [] });
    setNewCategoryName('');
  };

  const handleDeleteCategory = (category: string) => {
    const copy = { ...draftRules };
    delete copy[category];
    setDraftRules(copy);
  };

  const handleAddDoc = (category: string) => {
    const docText = (newDocInputs[category] || '').trim();
    if (!docText) return;
    setDraftRules({
      ...draftRules,
      [category]: [...(draftRules[category] || []), docText],
    });
    setNewDocInputs({ ...newDocInputs, [category]: '' });
  };

  const handleRemoveDoc = (category: string, index: number) => {
    setDraftRules({
      ...draftRules,
      [category]: draftRules[category].filter((_, i) => i !== index),
    });
  };

  const handleSave = () => {
    let toSave = draftRules;
    if (mode === 'json') {
      try {
        const parsed = JSON.parse(jsonText);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          setJsonError('JSON ต้องเป็น Object ของหมวดงานและรายการเอกสาร');
          return;
        }
        toSave = parsed as LegalRules;
        setDraftRules(toSave);
        setJsonError('');
      } catch {
        setJsonError('รูปแบบ JSON ไม่ถูกต้อง กรุณาตรวจสอบก่อนบันทึก');
        return;
      }
    }
    onSaveRules(toSave);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleResetDefault = () => {
    setDraftRules(DEFAULT_RULES);
    setJsonText(JSON.stringify(DEFAULT_RULES, null, 2));
    setJsonError('');
    onSaveRules(DEFAULT_RULES);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col h-full">
      <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <Scale className="w-5 h-5 text-blue-600 shrink-0" />
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              หลักเกณฑ์กฎหมาย PO.6 สำหรับการวิเคราะห์ AI
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              ระบบ AI จะนำเกณฑ์หมวดหมู่งานเหล่านี้ไปเทียบกับเอกสาร JSA ที่อัปโหลด
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {!isUnlocked ? (
            <button
              type="button"
              onClick={onRequestUnlock}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Lock className="w-3.5 h-3.5" />
              ปลดล็อกเพื่อแก้ไขเกณฑ์
            </button>
          ) : (
            <>
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => switchMode('visual')}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    mode === 'visual' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  <TableProperties className="w-3.5 h-3.5" />
                  ตัวแก้ไขตาราง
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('json')}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    mode === 'json' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  <Code2 className="w-3.5 h-3.5" />
                  JSON
                </button>
              </div>
              <button
                type="button"
                onClick={handleResetDefault}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                คืนค่าเริ่มต้น
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg whitespace-nowrap"
              >
                {savedNotice ? 'บันทึกแล้ว' : 'บันทึกการตั้งค่า'}
              </button>
            </>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6 bg-slate-50/50">
        {!isUnlocked ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Object.entries(rules).map(([category, docs]) => (
              <div key={category} className="bg-white border border-slate-200 rounded-xl p-5">
                <div className="flex items-center justify-between gap-2 pb-2.5 mb-3 border-b border-slate-100">
                  <h3 className="text-sm font-semibold text-slate-900">{category}</h3>
                  <span className="text-xs text-slate-500 tabular-nums">
                    {docs.length} รายการ
                  </span>
                </div>
                <ul className="space-y-1.5 list-disc pl-4 text-sm text-slate-600">
                  {docs.map((doc, idx) => (
                    <li key={`${doc}-${idx}`}>{doc}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ) : mode === 'visual' ? (
          <div className="space-y-5">
            <form
              onSubmit={handleAddCategory}
              className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row gap-2.5"
            >
              <input
                type="text"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="เพิ่มหมวดงานใหม่ตามกฎหมาย (เช่น งานเชื่อม/ตัดด้วยความร้อน)..."
                className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
              />
              <button
                type="submit"
                disabled={!newCategoryName.trim()}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg whitespace-nowrap disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                เพิ่มหมวดงาน
              </button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Object.entries(draftRules).map(([category, docs]) => (
                <div key={category} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
                  <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-100">
                    <h3 className="text-sm font-semibold text-slate-900">{category}</h3>
                    <button
                      type="button"
                      onClick={() => handleDeleteCategory(category)}
                      className="p-1 text-slate-400 hover:text-rose-600 rounded"
                      aria-label={`ลบหมวด ${category}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <ul className="space-y-2 flex-1 mb-4">
                    {docs.map((doc, idx) => (
                      <li
                        key={`${doc}-${idx}`}
                        className="flex items-start justify-between gap-2 text-sm text-slate-700 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200/70"
                      >
                        <span className="leading-snug">{doc}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveDoc(category, idx)}
                          className="text-slate-400 hover:text-rose-600 shrink-0 mt-0.5"
                          aria-label={`ลบเอกสาร ${doc}`}
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </li>
                    ))}
                    {docs.length === 0 && (
                      <li className="text-xs text-slate-400 py-2">ยังไม่มีรายการเอกสาร</li>
                    )}
                  </ul>

                  <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                    <input
                      type="text"
                      value={newDocInputs[category] || ''}
                      onChange={(e) =>
                        setNewDocInputs({ ...newDocInputs, [category]: e.target.value })
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddDoc(category);
                        }
                      }}
                      placeholder="เพิ่มชื่อเอกสารที่ต้องแนบ..."
                      className="flex-1 px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddDoc(category)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap"
                    >
                      เพิ่ม
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <label htmlFor="rules-json-editor" className="block text-xs font-medium text-slate-600 mb-2">
              แก้ไขข้อมูล JSON หลักเกณฑ์ PO.6 โดยตรง
            </label>
            <textarea
              id="rules-json-editor"
              value={jsonText}
              onChange={(e) => {
                setJsonText(e.target.value);
                if (jsonError) setJsonError('');
              }}
              spellCheck={false}
              className="w-full h-[440px] p-4 font-mono text-xs leading-relaxed bg-slate-50 text-slate-800 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
            />
            {jsonError && <p className="text-xs text-rose-600 mt-2">{jsonError}</p>}
          </div>
        )}
      </div>
    </div>
  );
};
