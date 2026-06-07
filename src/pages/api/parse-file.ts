import type { NextApiRequest, NextApiResponse } from "next";

export const config = {
  api: { bodyParser: { sizeLimit: "10mb" } },
};

/**
 * POST /api/parse-file
 * Body: { base64: string, mimeType: string, filename: string }
 * Extracts text from .txt / .md / .pdf files.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") return res.status(405).end();

  const { base64, mimeType, filename } = req.body as {
    base64: string;
    mimeType: string;
    filename: string;
  };

  if (!base64) return res.status(400).json({ error: "No file data provided" });

  const buffer = Buffer.from(base64, "base64");

  // Plain text or markdown — just decode the buffer
  if (
    mimeType?.startsWith("text/") ||
    filename?.endsWith(".md") ||
    filename?.endsWith(".txt")
  ) {
    const text = buffer.toString("utf-8");
    return res.status(200).json({ text, chars: text.length });
  }

  // PDF — use pdf-parse (server-side only)
  if (mimeType === "application/pdf" || filename?.endsWith(".pdf")) {
    try {
      // pdf-parse is a CommonJS module; import dynamically to avoid build issues
      // pdf-parse is a CommonJS module; use require to avoid TS import issues
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const pdfParse = require("pdf-parse") as (buf: Buffer) => Promise<{ text: string; numpages: number }>;
      const data = await pdfParse(buffer);
      return res.status(200).json({
        text: data.text,
        chars: data.text.length,
        pages: data.numpages,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      return res.status(500).json({ error: `PDF parsing failed: ${msg}` });
    }
  }

  return res
    .status(415)
    .json({ error: "Unsupported file type. Use .txt, .md, or .pdf" });
}
