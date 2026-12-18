"use client";

import React, { useState } from "react";
import type { ExtractedDocument, ValidationReport } from "@/lib/schema/document.schema";

interface ExportToolbarProps {
    doc: ExtractedDocument;
    validation: ValidationReport;
    approved: boolean;
}

function toCsv(doc: ExtractedDocument, approved: boolean): string {
    const header = [
        "document_type",
        "document_number",
        "issuer",
        "recipient",
        "issue_date",
        "currency",
        "subtotal",
        "tax",
        "total",
        "approved",
        "item_description",
        "item_quantity",
        "item_unit_price",
        "item_line_total",
    ];

    const escape = (val: unknown) => {
        const str = val === null || val === undefined ? "" : String(val);
        return `"${str.replace(/"/g, '""')}"`;
    };

    const rows =
        doc.items.length > 0
            ? doc.items.map((item) => [
                doc.documentType,
                doc.documentNumber,
                doc.issuer,
                doc.recipient,
                doc.issueDate,
                doc.currency,
                doc.subtotal,
                doc.tax,
                doc.total,
                approved,
                item.description,
                item.quantity,
                item.unitPrice,
                item.lineTotal,
            ])
            : [
                [
                    doc.documentType,
                    doc.documentNumber,
                    doc.issuer,
                    doc.recipient,
                    doc.issueDate,
                    doc.currency,
                    doc.subtotal,
                    doc.tax,
                    doc.total,
                    approved,
                    "",
                    "",
                    "",
                    "",
                ],
            ];

    return [header.map(escape).join(","), ...rows.map((r) => r.map(escape).join(","))].join(
        "\n"
    );
}

function downloadFile(content: string, filename: string, mimeType: string) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
}

export function ExportToolbar({ doc, validation, approved }: ExportToolbarProps) {
    const [copied, setCopied] = useState(false);

    const payload = JSON.stringify(
        {
            approved,
            validation,
            document: doc,
        },
        null,
        2
    );

    const handleCopy = async () => {
        await navigator.clipboard.writeText(payload);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="flex flex-wrap items-center gap-2">
            <button
                type="button"
                onClick={handleCopy}
                className="rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 cursor-pointer"
            >
                {copied ? "✓ JSON copiado" : "Copiar JSON"}
            </button>
            <button
                type="button"
                onClick={() =>
                    downloadFile(payload, "docucheck-resultado.json", "application/json")
                }
                className="rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 cursor-pointer"
            >
                Descargar JSON
            </button>
            <button
                type="button"
                onClick={() =>
                    downloadFile(
                        toCsv(doc, approved),
                        "docucheck-resultado.csv",
                        "text/csv;charset=utf-8;"
                    )
                }
                className="rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 cursor-pointer"
            >
                Descargar CSV
            </button>
        </div>
    );
}