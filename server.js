import "dotenv/config";
import express from "express";
import helmet from "helmet";
import multer from "multer";
import rateLimit from "express-rate-limit";
import { GoogleGenAI } from "@google/genai";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
const PORT = Number(process.env.PORT || 3000);
const MODEL = process.env.GEMINI_IMAGE_MODEL || "gemini-2.5-flash-image";

app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "blob:"],
      connectSrc: ["'self'"]
    }
  }
}));
app.use(express.static(path.join(__dirname, "public")));
app.use("/api/", rateLimit({ windowMs: 60_000, limit: 8, standardHeaders: "draft-7", legacyHeaders: false }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    const allowed = ["image/png", "image/jpeg", "image/webp"];
    cb(allowed.includes(file.mimetype) ? null : new Error("Format gambar harus PNG, JPG, atau WEBP."), allowed.includes(file.mimetype));
  }
});

function getAI() {
  if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY.includes("PASTE_API_KEY")) {
    throw new Error("API key belum dipasang. Isi GEMINI_API_KEY di file .env pada server.");
  }
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, app: "KOLABAI IMAGE MASTER STUDIO", model: MODEL });
});

app.post("/api/generate", upload.single("reference"), async (req, res) => {
  try {
    const prompt = String(req.body.prompt || "").trim();
    const mode = String(req.body.mode || "text");
    const ratio = String(req.body.ratio || "9:16");
    const style = String(req.body.style || "Photorealistic");
    const quality = String(req.body.quality || "Standard");

    if (!prompt) return res.status(400).json({ error: "Prompt belum diisi." });
    if (prompt.length > 4000) return res.status(400).json({ error: "Prompt terlalu panjang (maksimal 4.000 karakter)." });
    if (mode === "edit" && !req.file) return res.status(400).json({ error: "Mode Image to Image memerlukan gambar referensi." });

    const fullPrompt = [
      "You are the image creation engine for KOLABAI IMAGE MASTER STUDIO.",
      `Visual style: ${style}.`,
      `Requested aspect ratio: ${ratio}.`,
      `Quality preference: ${quality}.`,
      mode === "edit"
        ? "Edit the supplied reference image according to the user's instruction. Preserve elements not explicitly requested to change."
        : "Create a new image from the user's description.",
      "Follow the user's visual instructions faithfully. Do not add captions, watermarks, or extra text unless explicitly requested.",
      `USER INSTRUCTION: ${prompt}`
    ].join("\n");

    const contents = [];
    if (req.file) {
      contents.push({
        inlineData: {
          mimeType: req.file.mimetype,
          data: req.file.buffer.toString("base64")
        }
      });
    }
    contents.push(fullPrompt);

    const ai = getAI();
    const response = await ai.models.generateContent({
      model: MODEL,
      contents,
      config: { responseModalities: ["TEXT", "IMAGE"] }
    });

    const parts = response.candidates?.[0]?.content?.parts || [];
    const imagePart = parts.find(part => part.inlineData?.data);
    const textPart = parts.find(part => part.text)?.text || "";

    if (!imagePart) {
      return res.status(502).json({
        error: textPart || "Model tidak mengembalikan gambar. Coba sederhanakan prompt atau periksa dukungan model."
      });
    }

    res.json({
      ok: true,
      image: `data:${imagePart.inlineData.mimeType || "image/png"};base64,${imagePart.inlineData.data}`,
      note: textPart,
      model: MODEL
    });
  } catch (error) {
    console.error("Generate error:", error);
    const message = error?.message || "Terjadi kesalahan saat membuat gambar.";
    res.status(500).json({ error: message });
  }
});

app.use((error, _req, res, _next) => {
  if (error instanceof multer.MulterError) {
    return res.status(400).json({ error: error.code === "LIMIT_FILE_SIZE" ? "Ukuran gambar maksimal 8 MB." : error.message });
  }
  res.status(400).json({ error: error.message || "Permintaan tidak valid." });
});

app.listen(PORT, () => {
  console.log(`KOLABAI Image Master Studio berjalan di http://localhost:${PORT}`);
});
