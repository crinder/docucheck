"use client";

import React from "react";
import type { ExtractedDocument, LineItem } from "@/lib/schema/document.schema";

interface ReviewEditorProps {
    doc: ExtractedDocument;
    onChange: (updated: ExtractedDocument) => void;
}

function parseNullableNumber(value: string): number | null {
    if (value.trim() === "") return null;
    const num = Number(value);
    return Number.isNaN(num) ? null : num;
}

const inputCls =
    "w-full rounded-md border border-[#252830] bg-[#121418] px-2.5 py-1.5 text-sm text-[#f3f4f6] focus:border-[#525866] focus:outline-none";
const numInputCls = `${inputCls} tabular-nums font-mono text-[13px]`;

export function ReviewEditor({ doc, onChange }: ReviewEditorProps) {
    const updateField = <K extends keyof ExtractedDocument>(
        key: K,
        value: ExtractedDocument[K]
    ) => {
        onChange({ ...doc, [key]: value });
    };

    const updateItem = (index: number, patch: Partial<LineItem>) => {
        const nextItems = doc.items.map((item, i) =>
            i === index ? { ...item, ...patch } : item
        );
        updateField("items", nextItems);
    };

    const addItem = () => {
        updateField("items", [
            ...doc.items,
            { description: "Nuevo ítem", quantity: 1, unitPrice: 0, lineTotal: 0 },
        ]);
    };

    const removeItem = (index: number) => {
        updateField(
            "items",
            doc.items.filter((_, i) => i !== index)
        );
    };

    return (
        <div className="space-y-4 rounded-md border border-[#252830] bg-[#14171c] p-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                    <label className="mb-1 block text-[11px] text-[#8d93a0]">Tipo</label>
                    <select
                        value={doc.documentType}
                        onChange={(e) =>
                            updateField(
                                "documentType",
                                e.target.value as ExtractedDocument["documentType"]
                            )
                        }
                        className={inputCls}
                    >
                        <option value="invoice">Factura (invoice)</option>
                        <option value="receipt">Recibo (receipt)</option>
                        <option value="unknown">No identificado</option>
                    </select>
                </div>

                <div>
                    <label className="mb-1 block text-[11px] text-[#8d93a0]">
                        N° Documento
                    </label>
                    <input
                        type="text"
                        value={doc.documentNumber ?? ""}
                        onChange={(e) =>
                            updateField("documentNumber", e.target.value || null)
                        }
                        className={`${inputCls} font-mono text-[13px]`}
                    />
                </div>

                <div>
                    <label className="mb-1 block text-[11px] text-[#8d93a0]">
                        Fecha (YYYY-MM-DD)
                    </label>
                    <input
                        type="text"
                        value={doc.issueDate ?? ""}
                        onChange={(e) => updateField("issueDate", e.target.value || null)}
                        className={`${inputCls} font-mono text-[13px] tabular-nums`}
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                    <label className="mb-1 block text-[11px] text-[#8d93a0]">
                        Emisor / Comercio
                    </label>
                    <input
                        type="text"
                        value={doc.issuer ?? ""}
                        onChange={(e) => updateField("issuer", e.target.value || null)}
                        className={inputCls}
                    />
                </div>

                <div>
                    <label className="mb-1 block text-[11px] text-[#8d93a0]">
                        Receptor
                    </label>
                    <input
                        type="text"
                        value={doc.recipient ?? ""}
                        onChange={(e) => updateField("recipient", e.target.value || null)}
                        className={inputCls}
                    />
                </div>

                <div>
                    <label className="mb-1 block text-[11px] text-[#8d93a0]">Moneda</label>
                    <input
                        type="text"
                        value={doc.currency ?? ""}
                        onChange={(e) => updateField("currency", e.target.value || null)}
                        className={`${inputCls} font-mono text-[13px] uppercase`}
                    />
                </div>
            </div>

            <div className="grid grid-cols-3 gap-3 border-t border-[#22252c] pt-3">
                <div>
                    <label className="mb-1 block text-[11px] text-[#8d93a0]">
                        Subtotal
                    </label>
                    <input
                        type="number"
                        step="0.01"
                        value={doc.subtotal ?? ""}
                        onChange={(e) =>
                            updateField("subtotal", parseNullableNumber(e.target.value))
                        }
                        className={numInputCls}
                    />
                </div>

                <div>
                    <label className="mb-1 block text-[11px] text-[#8d93a0]">
                        Impuestos
                    </label>
                    <input
                        type="number"
                        step="0.01"
                        value={doc.tax ?? ""}
                        onChange={(e) =>
                            updateField("tax", parseNullableNumber(e.target.value))
                        }
                        className={numInputCls}
                    />
                </div>

                <div>
                    <label className="mb-1 block text-[11px] text-[#8d93a0]">Total</label>
                    <input
                        type="number"
                        step="0.01"
                        value={doc.total ?? ""}
                        onChange={(e) =>
                            updateField("total", parseNullableNumber(e.target.value))
                        }
                        className={`${numInputCls} font-semibold text-white`}
                    />
                </div>
            </div>

            <div className="space-y-2 border-t border-[#22252c] pt-3">
                <div className="flex items-center justify-between">
                    <span className="text-xs text-[#b8beca] tabular-nums">
                        Partidas ({doc.items.length})
                    </span>
                    <button
                        type="button"
                        onClick={addItem}
                        className="cursor-pointer rounded border border-[#2c303a] bg-[#1a1d24] px-2.5 py-1 text-xs text-[#d5dae3] hover:border-[#414756]"
                    >
                        + Agregar ítem
                    </button>
                </div>

                {doc.items.length > 0 && (
                    <div className="hidden grid-cols-12 gap-2 px-1 text-[10px] uppercase tracking-wider text-[#727885] sm:grid">
                        <span className="col-span-6">Concepto</span>
                        <span className="col-span-1 text-right">Cant.</span>
                        <span className="col-span-2 text-right">P. Unit.</span>
                        <span className="col-span-2 text-right">Total</span>
                        <span className="col-span-1" />
                    </div>
                )}

                {doc.items.map((item, idx) => (
                    <div
                        key={idx}
                        className="grid grid-cols-12 items-center gap-2 rounded border border-[#20232a] bg-[#111317] p-1.5"
                    >
                        <input
                            type="text"
                            placeholder="Descripción"
                            value={item.description}
                            onChange={(e) => updateItem(idx, { description: e.target.value })}
                            className="col-span-12 rounded border border-[#252830] bg-[#14171c] px-2 py-1 text-xs text-white sm:col-span-6"
                        />
                        <input
                            type="number"
                            step="any"
                            placeholder="Cant."
                            value={item.quantity ?? ""}
                            onChange={(e) =>
                                updateItem(idx, { quantity: parseNullableNumber(e.target.value) })
                            }
                            className="col-span-4 rounded border border-[#252830] bg-[#14171c] px-2 py-1 text-right font-mono text-xs tabular-nums text-white sm:col-span-1"
                        />
                        <input
                            type="number"
                            step="0.01"
                            placeholder="P. Unit."
                            value={item.unitPrice ?? ""}
                            onChange={(e) =>
                                updateItem(idx, { unitPrice: parseNullableNumber(e.target.value) })
                            }
                            className="col-span-4 rounded border border-[#252830] bg-[#14171c] px-2 py-1 text-right font-mono text-xs tabular-nums text-white sm:col-span-2"
                        />
                        <input
                            type="number"
                            step="0.01"
                            placeholder="Total"
                            value={item.lineTotal ?? ""}
                            onChange={(e) =>
                                updateItem(idx, { lineTotal: parseNullableNumber(e.target.value) })
                            }
                            className="col-span-3 rounded border border-[#252830] bg-[#14171c] px-2 py-1 text-right font-mono text-xs tabular-nums text-white sm:col-span-2"
                        />
                        <button
                            type="button"
                            onClick={() => removeItem(idx)}
                            title="Eliminar ítem"
                            className="col-span-1 cursor-pointer text-center text-xs text-[#7c8290] hover:text-rose-400"
                        >
                            ✕
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
}