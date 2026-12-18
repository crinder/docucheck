import { GoogleGenAI, Type, type Schema } from "@google/genai";
import {
    ExtractedDocumentSchema,
    type ExtractedDocument,
} from "@/lib/schema/document.schema";
import { z } from "zod";

const SingleDocumentSchema: Schema = {
    type: Type.OBJECT,
    properties: {
        documentType: {
            type: Type.STRING,
            enum: ["invoice", "receipt", "unknown"],
            description:
                "Tipo de documento: 'invoice' para factura formal, 'receipt' para recibo o ticket, 'unknown' si no está claro.",
        },
        documentNumber: {
            type: Type.STRING,
            description: "Número de factura o comprobante si existe; si no existe, devuelve null.",
        },
        issuer: {
            type: Type.STRING,
            description: "Nombre del emisor, proveedor o comercio; si no es legible, devuelve null.",
        },
        recipient: {
            type: Type.STRING,
            description: "Nombre del cliente o receptor (principalmente en facturas); si no aplica, devuelve null.",
        },
        issueDate: {
            type: Type.STRING,
            description: "Fecha de emisión en formato YYYY-MM-DD si es legible; si no, devuelve null.",
        },
        currency: {
            type: Type.STRING,
            description: "Código de moneda (ej. USD, EUR, VES) o símbolo detectado; si no hay, devuelve null.",
        },
        subtotal: {
            type: Type.NUMBER,
            description: "Monto subtotal antes de impuestos; si no figura, devuelve null.",
        },
        tax: {
            type: Type.NUMBER,
            description: "Monto total de impuestos (ej. IVA, tax); si no figura, devuelve null.",
        },
        total: {
            type: Type.NUMBER,
            description: "Monto total final pagado o facturado; si no figura, devuelve null.",
        },
        items: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    description: {
                        type: Type.STRING,
                        description: "Descripción del producto o servicio.",
                    },
                    quantity: {
                        type: Type.NUMBER,
                        description: "Cantidad del ítem; si no figura, devuelve null.",
                    },
                    unitPrice: {
                        type: Type.NUMBER,
                        description: "Precio unitario; si no figura, devuelve null.",
                    },
                    lineTotal: {
                        type: Type.NUMBER,
                        description: "Importe total de la línea; si no figura, devuelve null.",
                    },
                },
                required: ["description"],
            },
        },
    },
    required: ["documentType", "items"],
};

const multiExtractionResponseSchema: Schema = {
    type: Type.OBJECT,
    properties: {
        documents: {
            type: Type.ARRAY,
            items: SingleDocumentSchema,
            description:
                "Lista de todas las facturas o recibos encontrados en el archivo (1 o más).",
        },
    },
    required: ["documents"],
};

const MultiExtractionOutputSchema = z.object({
    documents: z.array(ExtractedDocumentSchema).default([]),
});

function normalizeNullStrings(value: unknown): unknown {
    if (typeof value === "string") {
        const trimmed = value.trim();
        if (
            trimmed === "" ||
            trimmed.toLowerCase() === "null" ||
            trimmed.toLowerCase() === "undefined" ||
            trimmed.toLowerCase() === "n/a"
        ) {
            return null;
        }
        return trimmed;
    }
    if (Array.isArray(value)) {
        return value.map(normalizeNullStrings);
    }
    if (value && typeof value === "object") {
        const out: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(value)) {
            out[k] = normalizeNullStrings(v);
        }
        return out;
    }
    return value;
}

const EXTRACTION_PROMPT = `
Eres un extractor documental estricto. Analiza el archivo adjunto (PDF o imagen) y detecta ÚNICAMENTE facturas, recibos, tickets o comprobantes de pago/venta reales.

Reglas de rechazo (MUY IMPORTANTES):
- Si la imagen es un logo, ícono, infografía, meme, diagrama o captura sin estructura de factura/recibo, NO inventes un documento vacío ni uses "unknown" como comodín: devuelve {"documents": []}.
- Solo incluye un elemento en "documents" si existe al menos un emisor/comercio o un importe/total real legible.

Reglas de extracción:
- Extrae TODOS los documentos reales en el orden en que aparecen.
- NO transcribas la palabra "null", "N/A" ni cadenas vacías: si un campo no existe o no es legible, usa null real (JSON null).
- Normaliza la fecha a YYYY-MM-DD solo si día, mes y año son claros; si no, null.
- Convierte montos a números decimales sin símbolos de moneda ni separadores de miles.
- No corrijas matemáticas ni inventes partidas.
Reglas adicionales de confianza:
- Un documento puede ser válido aunque algunos campos sean ilegibles.
- Nunca descartes una factura real únicamente porque falten datos.
- Si no puedes determinar un valor con suficiente confianza, devuelve null.
- No confundas importes de referencia, saldos anteriores o límites de crédito con el total de la factura.
- Conserva el orden de los documentos y sus partidas.
- Si un PDF contiene varias páginas pertenecientes a una misma factura, no las interpretes como documentos independientes.
`.trim();

export async function extractDocumentWithGemini(
    buffer: Buffer,
    mimeType: string
): Promise<ExtractedDocument[]> {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        throw new Error("MISSING_API_KEY");
    }

    const ai = new GoogleGenAI({ apiKey });
    const base64Data = buffer.toString("base64");
    const modelName = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

    const response = await generateWithRetry(ai, {
        model: modelName,
        contents: [
            {
                inlineData: {
                    mimeType,
                    data: base64Data,
                },
            },
            { text: EXTRACTION_PROMPT },
        ],
        config: {
            responseMimeType: "application/json",
            responseSchema: multiExtractionResponseSchema,
            temperature: 0,
        },
    });

    const rawText = response.text;
    if (!rawText) {
        throw new Error("EMPTY_MODEL_RESPONSE");
    }

    const parsedJson = JSON.parse(rawText);
    const sanitizedJson = normalizeNullStrings(parsedJson);
    const parsed = MultiExtractionOutputSchema.parse(sanitizedJson);
    return parsed.documents;
}

export function isTransientGeminiError(err: unknown): boolean {
    const raw = err instanceof Error ? err.message : String(err);
    const status =
        typeof err === "object" && err !== null && "status" in err
            ? Number((err as { status?: unknown }).status)
            : NaN;

    return (
        status === 503 ||
        status === 429 ||
        raw.includes('"code":503') ||
        raw.includes("UNAVAILABLE") ||
        raw.includes("high demand") ||
        raw.includes('"code":429')
    );
}

async function generateWithRetry(
    ai: GoogleGenAI,
    params: Parameters<GoogleGenAI["models"]["generateContent"]>[0],
    maxAttempts = 3
) {
    let lastError: unknown;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
            return await ai.models.generateContent(params);
        } catch (error) {
            lastError = error;
            if (!isTransientGeminiError(error) || attempt === maxAttempts) {
                throw error;
            }
            const backoffMs = 1000 * 2 ** (attempt - 1) + Math.floor(Math.random() * 400);
            await new Promise((resolve) => setTimeout(resolve, backoffMs));
        }
    }

    throw lastError;
}