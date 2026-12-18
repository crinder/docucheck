"use client";

import React from "react";
import type { ValidationReport } from "@/lib/schema/document.schema";

interface ValidationPanelProps {
    validation: ValidationReport;
}

export function ValidationPanel({ validation }: ValidationPanelProps) {
    const errors = validation.issues.filter((i) => i.severity === "error");
    const warnings = validation.issues.filter((i) => i.severity === "warning");

    return (
        <div className="space-y-2 border-b border-[#252830] pb-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
                <span
                    className={`rounded border px-2 py-0.5 font-medium ${validation.isValid
                            ? "border-emerald-500/30 bg-emerald-950/40 text-emerald-300"
                            : "border-rose-500/30 bg-rose-950/40 text-rose-300"
                        }`}
                >
                    {validation.isValid ? "Cuadre OK" : `${errors.length} error(es)`}
                </span>

                {warnings.length > 0 && (
                    <span className="rounded border border-amber-500/30 bg-amber-950/30 px-2 py-0.5 text-amber-300 tabular-nums">
                        {warnings.length} aviso(s)
                    </span>
                )}
            </div>

            {validation.issues.length > 0 && (
                <div className="space-y-1.5">
                    {validation.issues.map((issue, idx) => (
                        <p
                            key={`${issue.code}-${idx}`}
                            className={`rounded border px-2.5 py-1.5 text-xs ${issue.severity === "error"
                                    ? "border-rose-500/25 bg-rose-950/25 text-rose-200"
                                    : "border-amber-500/25 bg-amber-950/20 text-amber-200"
                                }`}
                        >
                            <span className="mr-1.5 font-mono text-[11px] opacity-80">
                                {issue.code}
                            </span>
                            {issue.message}
                        </p>
                    ))}
                </div>
            )}
        </div>
    );
}