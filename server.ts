import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { GoogleGenAI, Type } from '@google/genai';
import {
  SCHEMATIC_CATALOG_META,
  VALID_COMPONENT_TYPES,
  VALID_WIRE_TYPES,
  sanitizeAnalyzedSchematic,
} from './src/data/schematicCatalogMeta.ts';

const PORT = Number(process.env.PORT) || 3000;
const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB decoded limit
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const BASE64_PATTERN = /^[A-Za-z0-9+/=\s]+$/;

function buildCatalogPromptSpec(): string {
  return VALID_COMPONENT_TYPES.map((t) => {
    const m = SCHEMATIC_CATALOG_META[t];
    return `- ${t}: ${m.hintEn} | terminals:[${m.terminals.join(',')}] | prefix:${m.prefix} | size:${m.width}x${m.height}`;
  }).join('\n');
}

const SYSTEM_INSTRUCTION = `You are an expert industrial electrical, HVAC/refrigeration, pneumatic, and hydraulic CAD engineer.
Your task is to inspect an uploaded or photographed schematic/circuit diagram (hand-drawn sketch, printed datasheet, textbook diagram, CAD screenshot, or photo of a wiring diagram) and convert it accurately into a structured, directly simulatable schematic using ONLY the supported component types and exact terminal IDs below.

SUPPORTED COMPONENT CATALOG (type: description | exact terminal IDs | tag prefix | box size):
${buildCatalogPromptSpec()}

STRICT ENGINEERING & LAYOUT RULES:
1. Use ONLY component types from the catalog above and ONLY terminal IDs listed for each component. Never invent terminal IDs.
2. Link companion symbols using the SAME tag:
   - A contactor coil (contactor_coil) and its power contacts (contactor_poles) and auxiliary contacts (aux_no, aux_nc) MUST share the exact same tag (e.g., "KM1").
   - A control relay coil (relay_coil) and its aux_no/aux_nc contacts MUST share the same tag (e.g., "KA1").
   - Thermal overload power block (overload_power) and its overload_nc (95-96) / overload_no (97-98) contacts MUST share the same tag (e.g., "FR1").
   - Timer coil (timer_on / timer_off) and its timer_no (67-68) / timer_nc (55-56) contacts MUST share the same tag (e.g., "KT1").
3. Ensure every simulated circuit has proper power/fluid sources if implied by the drawing:
   - Electrical: include supply_3ph, supply_1ph, supply_dc24, or supply_dc12 matching the circuit voltage and connect both supply lines (e.g., L1/N or +24V/0V) through the loads/coils so simulation energizes cleanly.
   - Pneumatics: connect air_compressor or air_tank -> frl_unit -> directional valve P port, valve A/B ports -> cylinder A/B. If the drawing shows a pneumatic cylinder + valve without a compressor drawn, add air_tank (with standaloneSource: true) or air_compressor + supply_1ph so it simulates immediately, and note that in warnings.
   - Hydraulics: connect hydraulic_tank (OUT) -> hydraulic_pump (T), pump (P) -> valve_4_3_hyd (P), valve (T) -> hydraulic_tank (RET), valve (A,B) -> cylinder_double or hydraulic_motor.
4. Coordinate Layout (20px grid):
   - Place power circuit on the left (x around 140..420) and control circuit to the right (x around 520..1080), or left-to-right flow for pneumatics/hydraulics.
   - All x and y MUST be multiples of 20.
   - Keep at least 140px horizontally and 120px vertically between component centers so components never overlap.
   - Keep top-to-bottom natural flow (sources at y=100, breakers y=240, switches/contacts y=380..540, coils/motors/cylinders y=680).
5. Language:
   - "titleAr", "summaryAr", "label", and "warnings" MUST be in clear technical Arabic.`;

const ANALYZE_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    titleAr: { type: Type.STRING, description: 'عنوان واضح للمخطط بالعربية' },
    domain: {
      type: Type.STRING,
      enum: ['electrical', 'hvac', 'pneumatic', 'hydraulic', 'mixed'],
    },
    summaryAr: {
      type: Type.STRING,
      description: 'ملخص فني مختصر للمكونات وطريقة عمل الدائرة المستخرجة بالعربية',
    },
    warnings: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'ملاحظات عن أجزاء غير واضحة في الصورة أو توصيلات أضيفت تلقائياً لإكمال المحاكاة',
    },
    components: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          type: { type: Type.STRING, enum: [...VALID_COMPONENT_TYPES] },
          tag: { type: Type.STRING },
          label: { type: Type.STRING },
          x: { type: Type.INTEGER },
          y: { type: Type.INTEGER },
          rotation: { type: Type.INTEGER, enum: [0, 90, 180, 270] },
          coilVoltage: { type: Type.STRING, enum: ['220V AC', '380V AC', '24V DC', '12V DC'] },
          ratedPowerKw: { type: Type.NUMBER },
          delaySeconds: { type: Type.NUMBER },
          tripCurrent: { type: Type.NUMBER },
          setPressureBar: { type: Type.NUMBER },
          maxPressureBar: { type: Type.NUMBER },
          lampColor: { type: Type.STRING, enum: ['green', 'red', 'amber', 'blue'] },
          linkedCylinderTag: { type: Type.STRING },
          triggerAt: { type: Type.STRING, enum: ['extended', 'retracted'] },
          standaloneSource: { type: Type.BOOLEAN },
        },
        required: ['id', 'type', 'tag', 'label', 'x', 'y', 'rotation'],
      },
    },
    wires: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          fromComponentId: { type: Type.STRING },
          fromTerminalId: { type: Type.STRING },
          toComponentId: { type: Type.STRING },
          toTerminalId: { type: Type.STRING },
          wireType: { type: Type.STRING, enum: [...VALID_WIRE_TYPES] },
        },
        required: [
          'fromComponentId',
          'fromTerminalId',
          'toComponentId',
          'toTerminalId',
          'wireType',
        ],
      },
    },
  },
  required: ['titleAr', 'domain', 'summaryAr', 'warnings', 'components', 'wires'],
};

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/schematic/analyze', async (req, res) => {
    try {
      const body = req.body as Record<string, unknown> | undefined;
      if (!body || typeof body !== 'object') {
        res.status(400).json({ error: 'صيغة الطلب غير صالحة.' });
        return;
      }

      const rawImage = typeof body.imageBase64 === 'string' ? body.imageBase64.trim() : '';
      let mimeType = typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : '';
      const hintAr = typeof body.hintAr === 'string' ? body.hintAr.trim().slice(0, 300) : '';

      if (!rawImage) {
        res.status(400).json({ error: 'يرجى إرفاق صورة المخطط أولاً.' });
        return;
      }

      let base64Data = rawImage;
      if (rawImage.startsWith('data:')) {
        const commaIdx = rawImage.indexOf(',');
        if (commaIdx === -1) {
          res.status(400).json({ error: 'صيغة رابط الصورة غير مكتملة.' });
          return;
        }
        const header = rawImage.slice(5, commaIdx);
        const parts = header.split(';');
        const extractedMime = (parts[0] || '').trim().toLowerCase();
        if (!mimeType) mimeType = extractedMime;
        base64Data = rawImage.slice(commaIdx + 1).trim();
      }

      if (mimeType === 'image/jpg') mimeType = 'image/jpeg';

      if (!ALLOWED_MIME_TYPES.has(mimeType)) {
        res.status(400).json({
          error: 'نوع الصورة غير مدعوم. يُسمح فقط بصور JPG أو PNG أو WebP.',
        });
        return;
      }

      const compactBase64 = base64Data.replace(/\s+/g, '');
      if (!compactBase64 || !BASE64_PATTERN.test(compactBase64)) {
        res.status(400).json({ error: 'بيانات الصورة المشفرة غير صالحة.' });
        return;
      }

      const approxBytes = Buffer.byteLength(compactBase64, 'base64');
      if (approxBytes === 0 || approxBytes > MAX_IMAGE_BYTES) {
        res.status(413).json({
          error: 'حجم الصورة يتجاوز الحد المسموح (10 ميجابايت). يرجى ضغطها أو تصويرها بدقة أقل.',
        });
        return;
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        res.status(500).json({
          error: 'خدمة التحليل البصري غير مفعّلة حالياً: لم يتم ضبط مفتاح GEMINI_API_KEY على الخادم.',
        });
        return;
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const userPrompt = hintAr
        ? `حلّل هذه الصورة واستخرج كافة العناصر والأسلاك/الأنابيب لتحويلها إلى مخطط قابل للتعديل والمحاكاة. ملاحظة المستخدم حول الرسمة: ${hintAr}`
        : 'حلّل هذه الصورة بدقة واستخرج كافة العناصر الكهربائية أو الهوائية أو الهيدروليكية والتوصيلات لتحويلها إلى مخطط تفاعلي جاهز للمحاكاة.';

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: [
          {
            role: 'user',
            parts: [
              { text: userPrompt },
              {
                inlineData: {
                  mimeType,
                  data: compactBase64,
                },
              },
            ],
          },
        ],
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: ANALYZE_RESPONSE_SCHEMA,
        },
      });

      const rawText = response.text;
      if (!rawText) {
        res.status(502).json({
          error: 'لم يُرجع نموذج التحليل البصري بيانات قابلة للقراءة. جرّب صورة أوضح.',
        });
        return;
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        res.status(502).json({
          error: 'تعذر تفسير مخرجات التحليل البصري. حاول التقاط صورة بإضاءة أفضل.',
        });
        return;
      }

      const sanitized = sanitizeAnalyzedSchematic(parsed);
      if (sanitized.components.length === 0) {
        res.status(422).json({
          error:
            'لم يتم التعرف على رموز أو قطع واضحة في الصورة. تأكد من وضوح الرسمة وإضاءتها أو استخدم وضع التتبع اليدوي.',
        });
        return;
      }

      res.json(sanitized);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      console.error('[api/schematic/analyze] error:', msg);
      const isQuota = /429|quota|rate/i.test(msg);
      const isAuth = /401|403|api key|permission/i.test(msg);
      res.status(isQuota ? 429 : isAuth ? 403 : 500).json({
        error: isQuota
          ? 'تم تجاوز حد الطلبات المؤقت لخدمة التحليل البصري. حاول مرة أخرى بعد قليل.'
          : isAuth
          ? 'تعذر التحقق من صلاحية مفتاح الذكاء الاصطناعي على الخادم.'
          : 'حدث خطأ أثناء تحليل الصورة. يرجى المحاولة مرة أخرى.',
      });
    }
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
