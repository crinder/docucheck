"use client";

import React, { useRef, useState } from "react";

const ACCEPTED_MIME = new Set([
    "application/pdf",
    "image/jpeg",
    "image/png",
]);
const MAX_BYTES = 10 * 1024 * 1024;

interface DropZoneProps {
    disabled?: boolean;
    compact?: boolean;
    onFileSelected: (file: File) => void;
    onReject?: (message: string) => void;
}

export function DropZone({
    disabled = false,
    compact = false,
    onFileSelected,
    onReject,
}: DropZoneProps) {
    const inputRef = useRef<HTMLInputElement | null>(null);
    const dragDepthRef = useRef(0);
    const [isDragging, setIsDragging] = useState(false);

    const validateAndEmit = (file: File | undefined) => {
        if (!file) return;

        if (!ACCEPTED_MIME.has(file.type)) {
            onReject?.("Formato no soportado. Usa PDF, JPG o PNG.");
            return;
        }

        if (file.size === 0 || file.size > MAX_BYTES) {
            onReject?.("El archivo debe pesar entre 1 byte y 10 MB.");
            return;
        }

        onFileSelected(file);
    };

    const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        if (disabled) return;
        dragDepthRef.current += 1;
        if (e.dataTransfer.items?.length) {
            setIsDragging(true);
        }
    };

    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        if (!disabled) {
            e.dataTransfer.dropEffect = "copy";
        }
    };

    const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
        if (dragDepthRef.current === 0) {
            setIsDragging(false);
        }
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        dragDepthRef.current = 0;
        setIsDragging(false);
        if (disabled) return;

        const dropped = e.dataTransfer.files?.[0];
        validateAndEmit(dropped);
    };

    return (
        <div
            role="button"
            tabIndex={disabled ? -1 : 0}
            onClick={() => !disabled && inputRef.current?.click()}
            onKeyDown={(e) => {
                if (!disabled && (e.key === "Enter" || e.key === " ")) {
                    e.preventDefault();
                    inputRef.current?.click();
                }
            }}
            onDragEnter={handleDragEnter}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`cursor-pointer rounded border border-dashed text-center transition-colors select-none ${compact ? "px-4 py-3" : "px-6 py-12"
                } ${disabled
                    ? "cursor-not-allowed border-[#26282d] bg-[#141619] opacity-60"
                    : isDragging
                        ? "border-[#e6e7ea] bg-[#1d2026]"
                        : "border-[#2c2f36] bg-[#15171b] hover:border-[#3e434d]"
                }`}
        >
            <input
                ref={inputRef}
                type="file"
                accept="application/pdf,image/jpeg,image/png"
                disabled={disabled}
                onChange={(e) => {
                    validateAndEmit(e.target.files?.[0]);
                    e.currentTarget.value = ""; // permite volver a subir el mismo archivo
                }}
                className="hidden"
            />

            {compact ? (
                <p className="text-xs text-[#c7cbd4]">
                    {isDragging
                        ? "Suelta el archivo para analizarlo"
                        : "Arrastra otro PDF, JPG o PNG aquí o haz clic para reemplazar"}
                </p>
            ) : (
                <div className="space-y-1.5">
                    <p className="text-sm font-medium text-white">
                        {isDragging
                            ? "Suelta el documento aquí"
                            : "Arrastra un PDF, JPG o PNG o haz clic para elegirlo"}
                    </p>
                    <p className="text-xs text-[#8e939e]">
                        Máximo 10 MB · Procesamiento en memoria sin guardar en servidor
                    </p>
                </div>
            )}
        </div>
    );
}