"use client";

import React from "react";
import type { ExtractedDocument } from "@/lib/schema/document.schema";
import { validateExtractedDocument } from "@/lib/validators/rules";

interface BatchTrayProps {
    docs: ExtractedDocument[];
    activeIndex: number;
    approvedByIndex: Record<number, boolean>;
    onSelect: (index: number) => void;
}

export function BatchTray({
    docs,
    activeIndex,
    approvedByIndex,
    onSelect,
}: BatchTrayProps) {
    return (
        <div className="border border-[#2a2d35] bg-[#14161a]">
            <div className="flex items-center justify-between border-b border-[#2a2d35] px-3.5 py-2 text-[11px] text-[#8d93a0]">
                <span className="font-mono uppercase tracking-wider">
                    Documentos del archivo ({docs.length})
                </span>
                <span>Clic para cambiar de factura</span>
            </div>

            <div className="grid grid-cols-1 divide-y divide-[#23262d] sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
                {docs.map((item, idx) => {
                    const isSelected = idx === activeIndex;
                    const report = validateExtractedDocument(item, new Set());
                    const isApproved = Boolean(approvedByIndex[idx]);
                    const formattedTotal =
                        item.total !== null
                            ? `${item.currency ?? ""} ${item.total.toFixed(2)}`.trim()
                            : "Sin total";

                    return (
                        <button
                            key={idx}
                            type="button"
                            onClick={() => onSelect(idx)}
                            className={`group flex cursor-pointer flex-col justify-between gap-2 p-3 text-left transition-colors ${isSelected
                                    ? "bg-[#1f242d] ring-1 ring-inset ring-amber-400/70"
                                    : "bg-[#14161a] hover:bg-[#191c22]"
                                }`}
                        >
                            <div className="flex items-center justify-between gap-2">
                                <span className="font-mono text-[11px] text-[#9aa0ad]">
                                    #{idx + 1} ·{" "}
                                    {item.documentType === "invoice"
                                        ? "FACTURA"
                                        : item.documentType === "receipt"
                                            ? "RECIBO"
                                            : "DOC"}
                                </span>
                                <span
                                    className={`font-mono text-[10px] uppercase ${isApproved
                                            ? "text-emerald-400"
                                            : report.isValid
                                                ? "text-[#8d93a0]"
                                                : "text-rose-400"
                                        }`}
                                >
                                    {isApproved ? "Aprobada" : report.isValid ? "OK" : "Revisar"}
                                </span>
                            </div>

                            <div className="min-w-0">
                                <p className="truncate text-xs font-medium text-[#f1f3f6]">
                                    {item.issuer || "Emisor no detectado"}
                                </p>
                                <p className="truncate font-mono text-[11px] text-[#7a808c]">
                                    {item.documentNumber || "Sin número"} · {item.issueDate || "Sin fecha"}
                                </p>
                            </div>

                            <div className="flex items-baseline justify-between border-t border-[#23262d] pt-2">
                                <span className="text-[10px] uppercase text-[#7a808c]">Total</span>
                                <span className="font-mono text-xs font-semibold tabular-nums text-amber-300">
                                    {formattedTotal}
                                </span>
                            </div>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}