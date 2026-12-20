import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

interface AnalyzeRequestBody {
  fileBase64?: string;
  mimeType?: string;
  rules?: Record<string, string[]>;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('MISSING_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function buildSystemInstruction(rules: Record<string, string[]>): string {
  const rulesStr = JSON.stringify(rules, null, 2);
  return `คุณคือ จป.วิชาชีพ (เจ้าหน้าที่ความปลอดภัยในการทำงานระดับวิชาชีพ) ที่เชี่ยวชาญการตรวจสอบเอกสาร JSA (Job Safety Analysis) สำหรับการอนุมัติ Work Permit ตามมาตรฐาน PO.6
หน้าที่ของคุณคือวิเคราะห์เอกสาร JSA ที่แนบมา โดยอ้างอิงเฉพาะข้อมูลที่ปรากฏจริงในเอกสารเท่านั้น ห้ามเดา ห้ามแต่งเติมข้อมูลที่ไม่มีในเอกสาร

1. "job_title": ดึงชื่องาน หรือหัวข้องานที่ระบุในเอกสาร JSA (ถ้าไม่พบให้ระบุ "ไม่ระบุชื่องานในเอกสาร")
2. "work_summary": สรุปลักษณะงานหลักและขั้นตอนสำคัญโดยย่อ 1-2 ประโยคจากตารางขั้นตอนการทำงาน เพื่อใช้ประกอบการตรวจความสอดคล้องทางกฎหมาย
3. "ppe": ดึงรายการอุปกรณ์คุ้มครองความปลอดภัยส่วนบุคคล (PPE) ที่ถูกทำเครื่องหมายติ๊กถูก (☑, ✓, ✔, X ในช่องสี่เหลี่ยม หรือวงกลมเลือก) เท่านั้น
   - ถ้าช่องสี่เหลี่ยมด้านหน้าเป็นช่องว่าง (☐) แม้จะมีตัวหนังสือเขียนกำกับไว้ หรือพิมพ์ระบุรายการไว้เฉยๆ ก็ **ห้ามนำมาแสดงเด็ดขาด**
   - ห้ามดึงชื่อ PPE จากตารางขั้นตอนการทำงานด้านล่างมาใส่ในหมวดนี้
4. "equipment": ค้นหาเครื่องมือหรืออุปกรณ์ที่ต้องแนบใบตรวจสภาพความปลอดภัย
   - ดึงเฉพาะเครื่องมือไฟฟ้า เครื่องจักร หรือเครื่องยนต์ ที่ระบุเป็นชื่อเฉพาะในเอกสาร (เช่น เครื่องสแกนหาแนวท่อ, Water Jet, Gas Detector, รถขุด, เครื่องเจียร, ตู้เชื่อม, รถเครน)
   - ห้ามดึงคำกว้างๆ (เช่น เครื่องมือช่าง, อุปกรณ์, เครื่องจักรทั่วไป, รถยนต์)
   - PPE ไม่ต้องแสดงในหมวดนี้ ยกเว้น เข็มขัดนิรภัย, เชือกนิรภัย หรือ Full Body Harness ที่ต้องตรวจสภาพก่อนใช้งาน
5. "legal": วิเคราะห์ลักษณะงานและขั้นตอนในเอกสาร JSA ว่าเข้าข่ายหลักเกณฑ์กฎหมายข้อใดบ้าง โดยอ้างอิงจากเกณฑ์ที่กำหนดด้านล่างนี้เท่านั้น และคัดลอกรายการเอกสารที่ต้องแนบให้ครบถ้วนตามเกณฑ์ พร้อมระบุเหตุผลสั้นๆ ("matched_reason") ว่าพบข้อความหรือขั้นตอนใดใน JSA ที่ทำให้เข้าข่าย:
${rulesStr}
6. "check_sheet": สรุปรายการทั้งหมดที่ต้องตรวจสอบก่อนเปิด Work Permit จากหมวด PPE, Equipment และ Legal ให้อยู่ในรูปแบบรายการตรวจสอบที่เป็นระบบ (ไม่ซ้ำซ้อนเกินจำเป็น แต่ครบทุกเอกสารและอุปกรณ์สำคัญ) โดยระบุ type เป็น "PPE", "Equipment" หรือ "Legal" เท่านั้น`;
}

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function callGeminiModel(
  ai: GoogleGenAI,
  model: string,
  fileBase64: string,
  mimeType: string,
  systemInstruction: string
) {
  const normalizedMime = mimeType === 'image/jpg' ? 'image/jpeg' : mimeType;
  const config: Record<string, unknown> = {
    systemInstruction,
    responseMimeType: 'application/json',
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        job_title: {
          type: Type.STRING,
          description: 'ชื่องานที่ระบุในเอกสาร JSA',
        },
        work_summary: {
          type: Type.STRING,
          description: 'สรุปลักษณะงานโดยย่อจากตารางขั้นตอนการทำงาน',
        },
        ppe: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'รายการ PPE ที่มีการติ๊กเลือก (☑) เท่านั้น',
        },
        equipment: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'เครื่องมือไฟฟ้า/เครื่องยนต์เฉพาะทางที่ต้องแนบใบตรวจสภาพ',
        },
        legal: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              task_type: { type: Type.STRING },
              matched_reason: { type: Type.STRING },
              required_docs: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ['task_type', 'matched_reason', 'required_docs'],
          },
          description: 'หมวดงานที่เข้าข่ายกฎหมายและเอกสารที่ต้องแนบ',
        },
        check_sheet: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              item: { type: Type.STRING },
              type: { type: Type.STRING },
            },
            required: ['item', 'type'],
          },
          description: 'รายการ Check Sheet สำหรับตรวจสอบก่อนเปิด Work Permit',
        },
      },
      required: ['job_title', 'work_summary', 'ppe', 'equipment', 'legal', 'check_sheet'],
    },
  };

  if (model === 'gemini-4-hydrogen') {
    config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
  }

  const timeoutPromise = new Promise<never>((_resolve, reject) => {
    setTimeout(() => reject(new Error('MODEL_TIMEOUT')), 25000);
  });

  return Promise.race([
    ai.models.generateContent({
      model,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: normalizedMime,
              data: fileBase64,
            },
          },
          {
            text: 'วิเคราะห์เอกสาร JSA ที่แนบมานี้ตามหลักเกณฑ์ PO.6 และตอบกลับเป็น JSON ตาม Schema ที่กำหนดอย่างเคร่งครัด',
          },
        ],
      },
      config,
    }),
    timeoutPromise,
  ]);
}

async function generateWithRetry(
  ai: GoogleGenAI,
  fileBase64: string,
  mimeType: string,
  systemInstruction: string
) {
  const attempts = [
    { model: 'gemini-4-hydrogen', delayMs: 0 },
    { model: 'gemini-4-hydrogen', delayMs: 500 },
    { model: 'gemini-3.5-flash-lite', delayMs: 300 },
    { model: 'gemini-3.5-flash-lite', delayMs: 700 },
  ];

  let lastError: unknown;

  for (const step of attempts) {
    if (step.delayMs > 0) {
      await sleep(step.delayMs);
    }
    try {
      return await callGeminiModel(ai, step.model, fileBase64, mimeType, systemInstruction);
    } catch (err: unknown) {
      lastError = err;
      const errMsg = err instanceof Error ? err.message : String(err);
      const isTransient =
        errMsg.includes('503') ||
        errMsg.includes('500') ||
        errMsg.includes('UNAVAILABLE') ||
        errMsg.includes('high demand') ||
        errMsg.includes('MODEL_TIMEOUT') ||
        errMsg.includes('fetch failed');
      if (!isTransient) {
        throw err;
      }
      console.warn(`Gemini attempt (${step.model}) transient error:`, errMsg);
    }
  }

  throw lastError;
}

async function createAppServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/analyze', async (req: Request, res: Response) => {
    try {
      const body = req.body as AnalyzeRequestBody;
      const fileBase64 = typeof body.fileBase64 === 'string' ? body.fileBase64.trim() : '';
      const mimeType = typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : '';
      const rules = body.rules && typeof body.rules === 'object' ? body.rules : {};

      if (!fileBase64) {
        res.status(400).json({ error: 'ไม่พบข้อมูลไฟล์เอกสาร กรุณาอัปโหลดไฟล์ใหม่' });
        return;
      }
      if (!ALLOWED_MIME_TYPES.has(mimeType)) {
        res.status(400).json({ error: 'รองรับเฉพาะไฟล์ PDF, JPG, PNG และ WebP เท่านั้น' });
        return;
      }

      const ai = getGeminiClient();
      const systemInstruction = buildSystemInstruction(rules);
      const response = await generateWithRetry(ai, fileBase64, mimeType, systemInstruction);

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'AI ไม่สามารถอ่านข้อมูลจากเอกสารได้ กรุณาตรวจสอบความคมชัดของไฟล์' });
        return;
      }

      const cleaned = rawText
        .replace(/```json/gi, '')
        .replace(/```/g, '')
        .trim();
      const startIndex = cleaned.indexOf('{');
      const endIndex = cleaned.lastIndexOf('}');
      const jsonSlice =
        startIndex !== -1 && endIndex !== -1 ? cleaned.slice(startIndex, endIndex + 1) : cleaned;

      const parsed = JSON.parse(jsonSlice);
      res.json(parsed);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      console.error('Analyze API error:', message);

      if (message === 'MISSING_API_KEY') {
        res.status(500).json({
          error: 'ยังไม่ได้ตั้งค่า GEMINI_API_KEY กรุณาตรวจสอบในเมนู Settings > Secrets',
        });
        return;
      }
      if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED') || message.includes('403')) {
        res.status(403).json({
          error: 'API Key ไม่ถูกต้องหรือไม่มีสิทธิ์เข้าถึง กรุณาตรวจสอบใน Settings > Secrets',
        });
        return;
      }
      if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
        res.status(429).json({
          error: 'โควตาการใช้งาน AI เต็มชั่วคราว กรุณารอสักครู่แล้วลองใหม่อีกครั้ง',
        });
        return;
      }
      if (
        message.includes('503') ||
        message.includes('UNAVAILABLE') ||
        message.includes('high demand') ||
        message.includes('MODEL_TIMEOUT')
      ) {
        res.status(503).json({
          error: 'ระบบ AI มีผู้ใช้งานหนาแน่นชั่วคราว กรุณากดลองวิเคราะห์อีกครั้งในอีกสักครู่',
        });
        return;
      }
      res.status(500).json({
        error: 'เกิดข้อผิดพลาดระหว่างการวิเคราะห์เอกสารด้วย AI กรุณาลองใหม่อีกครั้ง',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`JSA Verification PO.6 server running on http://0.0.0.0:${PORT}`);
  });
}

createAppServer();
