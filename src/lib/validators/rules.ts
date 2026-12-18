import type { ExtractedDocument, ValidationIssue, ValidationReport } from "@/lib/schema/document.schema";

const MONEY_TOLERANCE = 0.02;

function nearlyEqual(a: number, b: number, tolerance = MONEY_TOLERANCE): boolean {
    return Math.abs(a - b) <= tolerance;
}

export function buildDocumentFingerprint(doc: ExtractedDocument): string {
    const parts = [
        doc.documentType,
        (doc.documentNumber ?? "").trim().toLowerCase(),
        (doc.issuer ?? "").trim().toLowerCase(),
        (doc.issueDate ?? "").trim(),
        doc.total !== null ? doc.total.toFixed(2) : "",
    ];
    return parts.join("|");
}

export function validateExtractedDocument(
    doc: ExtractedDocument,
    seenFingerprints: Set<string> = new Set()
): ValidationReport {
    const issues: ValidationIssue[] = [];
    const fingerprint = buildDocumentFingerprint(doc);

    // Campos obligatorios según tipo
    if (doc.documentType === "unknown") {
        issues.push({
            code: "UNKNOWN_DOC_TYPE",
            severity: "warning",
            field: "documentType",
            message: "No se pudo identificar claramente si es factura o recibo.",
        });
    }

    if (!doc.issuer || !doc.issuer.trim()) {
        issues.push({
            code: "MISSING_ISSUER",
            severity: "error",
            field: "issuer",
            message: "Falta el nombre del emisor o comercio.",
        });
    }

    if (doc.total === null || Number.isNaN(doc.total)) {
        issues.push({
            code: "MISSING_TOTAL",
            severity: "error",
            field: "total",
            message: "Falta el importe total del documento.",
        });
    }

    if (doc.documentType === "invoice" && (!doc.documentNumber || !doc.documentNumber.trim())) {
        issues.push({
            code: "MISSING_INVOICE_NUMBER",
            severity: "warning",
            field: "documentNumber",
            message: "La factura no muestra un número de comprobante claro.",
        });
    }

    // Formato de fecha (YYYY-MM-DD)
    if (doc.issueDate) {
        const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;
        const parsed = new Date(`${doc.issueDate}T00:00:00Z`);
        if (!isoDateRegex.test(doc.issueDate) || Number.isNaN(parsed.getTime())) {
            issues.push({
                code: "INVALID_DATE_FORMAT",
                severity: "warning",
                field: "issueDate",
                message: `La fecha "${doc.issueDate}" no tiene un formato ISO válido (YYYY-MM-DD).`,
            });
        }
    } else {
        issues.push({
            code: "MISSING_DATE",
            severity: "warning",
            field: "issueDate",
            message: "No se detectó fecha de emisión.",
        });
    }

    // Consistencia entre partidas (cantidad * precio unitario vs importe de línea)
    doc.items.forEach((item, index) => {
        if (
            item.quantity !== null &&
            item.unitPrice !== null &&
            item.lineTotal !== null
        ) {
            const expectedLine = item.quantity * item.unitPrice;
            if (!nearlyEqual(expectedLine, item.lineTotal)) {
                issues.push({
                    code: "LINE_MATH_MISMATCH",
                    severity: "error",
                    field: `items.${index}.lineTotal`,
                    message: `Ítem ${index + 1} ("${item.description}"): ${item.quantity} × ${item.unitPrice} = ${expectedLine.toFixed(2)}, pero figura ${item.lineTotal.toFixed(2)}.`,
                });
            }
        }
    });

    // Coherencia entre detalle de partidas y subtotal / total
    const itemsWithTotal = doc.items.filter((i) => i.lineTotal !== null);
    if (itemsWithTotal.length > 0) {
        const itemsSum = itemsWithTotal.reduce((acc, i) => acc + (i.lineTotal ?? 0), 0);
        const referenceAmount = doc.subtotal ?? doc.total;

        if (referenceAmount !== null && !nearlyEqual(itemsSum, referenceAmount)) {
            issues.push({
                code: "ITEMS_SUM_MISMATCH",
                severity: "warning",
                field: "items",
                message: `La suma de ítems (${itemsSum.toFixed(2)}) difiere del monto de referencia (${referenceAmount.toFixed(2)}).`,
            });
        }
    }

    // Consistencia entre subtotal + impuestos y total
    if (doc.subtotal !== null && doc.total !== null) {
        const taxAmount = doc.tax ?? 0;
        const expectedTotal = doc.subtotal + taxAmount;
        if (!nearlyEqual(expectedTotal, doc.total)) {
            issues.push({
                code: "TOTAL_MATH_MISMATCH",
                severity: "error",
                field: "total",
                message: `Subtotal (${doc.subtotal.toFixed(2)}) + Impuestos (${taxAmount.toFixed(2)}) = ${expectedTotal.toFixed(2)}, pero el total es ${doc.total.toFixed(2)}.`,
            });
        }
    }

    // Duplicados dentro de la sesión
    if (fingerprint && seenFingerprints.has(fingerprint)) {
        issues.push({
            code: "DUPLICATE_IN_SESSION",
            severity: "warning",
            field: "documentNumber",
            message: "Posible documento duplicado detectado en la sesión actual.",
        });
    }

    const hasErrors = issues.some((issue) => issue.severity === "error");

    return {
        isValid: !hasErrors,
        issues,
        fingerprint,
    };
}