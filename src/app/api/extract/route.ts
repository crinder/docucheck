import { NextResponse } from "next/server";
import { extractDocumentWithGemini } from "@/lib/gemini/extractDocument";
import { validateExtractedDocument } from "@/lib/validators/rules";

const ALLOWED_MIME_TYPES = new Set([
    "application/pdf",
    "image/jpeg",
    "image/png",
]);

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export async function POST(request: Request) {
    try {
        const formData = await request.formData();
        const file = formData.get("file");

        if (!(file instanceof File)) {
            return NextResponse.json(
                { error: "No se envió ningún archivo válido en el campo 'file'." },
                { status: 400 }
            );
        }

        if (!ALLOWED_MIME_TYPES.has(file.type)) {
            return NextResponse.json(
                {
                    error:
                        "Formato no soportado. Sube un archivo PDF, JPG o PNG.",
                },
                { status: 415 }
            );
        }

        if (file.size === 0 || file.size > MAX_FILE_SIZE_BYTES) {
            return NextResponse.json(
                {
                    error:
                        "El archivo está vacío o supera el límite máximo permitido de 10 MB.",
                },
                { status: 400 }
            );
        }

        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        const extractedDocs = await extractDocumentWithGemini(buffer, file.type);
        const validations = extractedDocs.map((item) =>
            validateExtractedDocument(item)
        );

        return NextResponse.json(
            {
                documents: extractedDocs,
                validations,
                meta: {
                    fileName: file.name,
                    mimeType: file.type,
                    sizeBytes: file.size,
                    count: extractedDocs.length,
                    processedAt: new Date().toISOString(),
                },
            },
            { status: 200 }
        );
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);

        if (message === "MISSING_API_KEY") {
            return NextResponse.json(
                { error: "Falta configurar GEMINI_API_KEY en el servidor." },
                { status: 500 }
            );
        }

        if (message.includes("429") || message.toLowerCase().includes("quota")) {
            return NextResponse.json(
                {
                    error:
                        "Se alcanzó temporalmente el límite de solicitudes de la API de Gemini. Intenta de nuevo en unos segundos.",
                },
                { status: 429 }
            );
        }

        console.error("[/api/extract] Error:", error);
        return NextResponse.json(
            { error: "No se pudo procesar el documento. Verifica que sea legible e intenta de nuevo." },
            { status: 500 }
        );
    }
}