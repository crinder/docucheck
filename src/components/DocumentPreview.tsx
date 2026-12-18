"use client";

import React, { useEffect, useState } from "react";

interface DocumentPreviewProps {
    file: File | null;
    samplePreview?: {
        title: string;
        subtitle: string;
        lines: string[];
    } | null;
}

export function DocumentPreview({ file, samplePreview }: DocumentPreviewProps) {
    const [objectUrl, setObjectUrl] = useState<string | null>(null);

    useEffect(() => {
        if (!file) {
            setObjectUrl(null);
            return;
        }
        const url = URL.createObjectURL(file);
        setObjectUrl(url);
        return () => URL.revokeObjectURL(url);
    }, [file]);

    if (file && objectUrl) {
        if (file.type === "application/pdf") {
            return (
                <div className="h-full min-h-[420px] rounded-xl border border-slate-800 bg-slate-900/60 overflow-hidden">
                    <iframe
                        src={objectUrl}
                        title={file.name}
                        className="w-full h-full min-h-[420px]"
                    />
                </div>
            );
        }

        return (
            <div className="h-full min-h-[420px] rounded-xl border border-slate-800 bg-slate-900/60 p-4 flex items-center justify-center overflow-auto">
                <img
                    src={objectUrl}
                    alt={file.name}
                    className="max-h-[540px] w-auto rounded-lg object-contain"
                />
            </div>
        );
    }

    if (samplePreview) {
        return (
            <div className="h-full min-h-[420px] rounded-xl border border-slate-800 bg-slate-900/70 p-6 font-mono text-sm text-slate-200 space-y-4">
                <div className="border-b border-slate-800 pb-3">
                    <p className="text-xs uppercase tracking-wider text-cyan-400">
                        Documento de prueba (simulación)
                    </p>
                    <h3 className="text-base font-semibold text-white mt-1">
                        {samplePreview.title}
                    </h3>
                    <p className="text-xs text-slate-400">{samplePreview.subtitle}</p>
                </div>
                <div className="space-y-1.5 text-xs leading-relaxed text-slate-300">
                    {samplePreview.lines.map((line, idx) => (
                        <p key={idx}>{line}</p>
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div className="h-full min-h-[420px] rounded-xl border border-dashed border-slate-800 bg-slate-900/40 flex items-center justify-center p-6 text-center text-sm text-slate-400">
            Sube un PDF, JPG o PNG, o carga un ejemplo para inspeccionar el documento aquí.
        </div>
    );
}