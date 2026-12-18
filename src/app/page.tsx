"use client";

import React, { useMemo, useState } from "react";
import type { ExtractedDocument } from "@/lib/schema/document.schema";
import { validateExtractedDocument } from "@/lib/validators/rules";
import { summarizeBatchTotals } from "@/lib/validators/batchSummary";
import { DropZone } from "@/components/DropZone";
import { BatchTray } from "@/components/BatchTray";
import { DocumentPreview } from "@/components/DocumentPreview";
import { ValidationPanel } from "@/components/ValidationPanel";
import { ReviewEditor } from "@/components/ReviewEditor";
import { ExportToolbar } from "@/components/ExportToolbar";

const SAMPLES: Array<{
  id: string;
  label: string;
  preview: { title: string; subtitle: string; lines: string[] };
  docs: ExtractedDocument[];
}> = [
    {
      id: "valid-invoice",
      label: "Factura muestra",
      preview: {
        title: "FACTURA #FAC-2026-084",
        subtitle: "Suministros Andinos C.A. · 2026-12-10",
        lines: [
          "Receptor: Comercial El Sol",
          "Papel Bond Carta (Resma) — 4 x $6.50 = $26.00",
          "Tóner Láser Negro — 1 x $74.00 = $74.00",
          "Subtotal $100.00 · IVA $16.00 · Total $116.00",
        ],
      },
      docs: [
        {
          documentType: "invoice",
          documentNumber: "FAC-2026-084",
          issuer: "Suministros Andinos C.A.",
          recipient: "Comercial El Sol",
          issueDate: "2026-12-10",
          currency: "USD",
          subtotal: 100,
          tax: 16,
          total: 116,
          items: [
            {
              description: "Papel Bond Carta (Resma)",
              quantity: 4,
              unitPrice: 6.5,
              lineTotal: 26,
            },
            {
              description: "Tóner Láser Negro",
              quantity: 1,
              unitPrice: 74,
              lineTotal: 74,
            },
          ],
        },
      ],
    },
    {
      id: "invalid-receipt",
      label: "Recibo con descuadre",
      preview: {
        title: "RECIBO #REC-902",
        subtitle: "Café & Panadería Central · 2026-12-12",
        lines: [
          "Croissant Mantequilla — 2 x $3.00 = $8.00",
          "Café Americano — 2 x $2.50 = $5.00",
          "Subtotal $13.00 · Impuesto $0.00 · Total $15.00",
        ],
      },
      docs: [
        {
          documentType: "receipt",
          documentNumber: "REC-902",
          issuer: "Café & Panadería Central",
          recipient: null,
          issueDate: "2026-12-12",
          currency: "USD",
          subtotal: 13,
          tax: 0,
          total: 15,
          items: [
            {
              description: "Croissant Mantequilla",
              quantity: 2,
              unitPrice: 3,
              lineTotal: 8,
            },
            {
              description: "Café Americano",
              quantity: 2,
              unitPrice: 2.5,
              lineTotal: 5,
            },
          ],
        },
      ],
    },
  ];

export default function HomePage() {
  const [file, setFile] = useState<File | null>(null);
  const [samplePreview, setSamplePreview] = useState<
    (typeof SAMPLES)[number]["preview"] | null
  >(null);
  const [docs, setDocs] = useState<ExtractedDocument[]>([]);
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [seenFingerprints, setSeenFingerprints] = useState<Set<string>>(
    () => new Set()
  );
  const [approvedByIndex, setApprovedByIndex] = useState<Record<number, boolean>>(
    {}
  );
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const currentDoc = docs[activeIndex] ?? null;
  const currentApproved = Boolean(approvedByIndex[activeIndex]);

  const validation = useMemo(() => {
    if (!currentDoc) return null;
    return validateExtractedDocument(currentDoc, seenFingerprints);
  }, [currentDoc, seenFingerprints]);

  const batchSummary = useMemo(() => summarizeBatchTotals(docs), [docs]);

  const approvedCount = useMemo(
    () => docs.filter((_, idx) => Boolean(approvedByIndex[idx])).length,
    [docs, approvedByIndex]
  );

  const registerSessionFingerprints = (extractedList: ExtractedDocument[]) => {
    const next = new Set(seenFingerprints);
    for (const item of extractedList) {
      const report = validateExtractedDocument(item, next);
      if (report.fingerprint) next.add(report.fingerprint);
    }
    setSeenFingerprints(next);
  };

  const processFile = async (selected: File) => {
    setErrorMsg(null);
    setApprovedByIndex({});
    setSamplePreview(null);
    setFile(selected);
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append("file", selected);

      const res = await fetch("/api/extract", { method: "POST", body: formData });
      const payload = await res.json();

      if (!res.ok) {
        setDocs([]);
        setActiveIndex(0);
        setErrorMsg(payload.error || "Error al procesar el documento.");
        return;
      }

      const extractedList: ExtractedDocument[] = Array.isArray(payload.documents)
        ? payload.documents
        : payload.data
          ? [payload.data]
          : [];

      if (extractedList.length === 0) {
        setDocs([]);
        setErrorMsg("No se detectaron documentos legibles en el archivo.");
        return;
      }

      setDocs(extractedList);
      setActiveIndex(0);
      registerSessionFingerprints(extractedList);
    } catch {
      setErrorMsg("Error de red al comunicarse con el servidor.");
    } finally {
      setLoading(false);
    }
  };

  const handleLoadSample = (sample: (typeof SAMPLES)[number]) => {
    const cloned = structuredClone(sample.docs);
    setErrorMsg(null);
    setApprovedByIndex({});
    setFile(null);
    setSamplePreview(sample.preview);
    setDocs(cloned);
    setActiveIndex(0);
    registerSessionFingerprints(cloned);
  };

  const handleUpdateCurrentDoc = (updated: ExtractedDocument) => {
    setDocs((prev) =>
      prev.map((item, idx) => (idx === activeIndex ? updated : item))
    );
    setApprovedByIndex((prev) => ({ ...prev, [activeIndex]: false }));
  };

  const handleToggleApproveCurrent = () => {
    setApprovedByIndex((prev) => ({
      ...prev,
      [activeIndex]: !prev[activeIndex],
    }));
  };

  return (
    <div className="min-h-screen bg-[#0f1115] text-[#e5e7eb]">
      <header className="border-b border-[#252830]">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-baseline gap-4">
            <h1 className="font-mono text-base font-semibold tracking-tight text-white">
              DOCUCHECK
            </h1>
            <span className="hidden text-xs text-[#7c8290] sm:inline">
              Auditoría y cuadre de facturas en memoria
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {SAMPLES.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => handleLoadSample(sample)}
                className="cursor-pointer rounded border border-[#2a2d36] bg-[#16191f] px-3 py-1.5 text-xs text-[#c4c9d4] hover:border-[#414756] hover:text-white"
              >
                {sample.label}
              </button>
            ))}
            {docs.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setDocs([]);
                  setFile(null);
                  setSamplePreview(null);
                  setErrorMsg(null);
                  setActiveIndex(0);
                }}
                className="cursor-pointer rounded border border-[#2a2d36] px-3 py-1.5 text-xs text-[#8d93a0] hover:text-white"
              >
                Nueva carga
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1400px] space-y-5 px-6 py-6">
        {docs.length === 0 && !loading && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <DropZone
                disabled={loading}
                onFileSelected={processFile}
                onReject={setErrorMsg}
              />
            </div>
            <aside className="flex flex-col justify-between rounded-md border border-[#252830] bg-[#14171c] p-5 lg:col-span-4">
              <div className="space-y-2">
                <p className="font-mono text-[11px] uppercase tracking-wider text-amber-400">
                  Control de lote
                </p>
                <h2 className="text-sm font-medium text-white">
                  Extracción con IA, cuadre determinista
                </h2>
                <p className="text-xs leading-relaxed text-[#8d93a0]">
                  Sube un PDF con una o varias facturas. Agrupamos totales por moneda,
                  detectamos descuadres y exportamos JSON o CSV.
                </p>
              </div>
              <div className="mt-5 flex flex-col gap-2 border-t border-[#22252c] pt-4">
                {SAMPLES.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => handleLoadSample(sample)}
                    className="cursor-pointer rounded border border-[#2a2d36] bg-[#181b21] px-3 py-2 text-left text-xs text-[#d0d5df] hover:border-amber-400/60"
                  >
                    Cargar {sample.label.toLowerCase()} →
                  </button>
                ))}
              </div>
            </aside>
          </div>
        )}

        {errorMsg && (
          <div className="rounded-md border border-rose-500/40 bg-rose-950/30 px-4 py-3 text-xs text-rose-200">
            {errorMsg}
          </div>
        )}

        {loading && (
          <div className="rounded-md border border-[#252830] bg-[#14171c] px-4 py-8 font-mono text-xs text-[#9aa0ad]">
            Extrayendo documentos y calculando totales del lote...
          </div>
        )}

        {!loading && currentDoc && validation && (
          <section className="space-y-5">
            <div className="grid grid-cols-1 gap-px overflow-hidden rounded-md border border-[#252830] bg-[#252830] sm:grid-cols-3">
              <div className="bg-[#14171c] px-4 py-3">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#7c8290]">
                  Total acumulado del lote
                </p>
                <div className="mt-1 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                  {batchSummary.byCurrency.length > 0 ? (
                    batchSummary.byCurrency.map((entry) => (
                      <span
                        key={entry.currency}
                        className="font-mono text-lg font-semibold tabular-nums text-amber-300"
                      >
                        {entry.currency === "N/A" ? "" : `${entry.currency} `}
                        {entry.total.toFixed(2)}
                      </span>
                    ))
                  ) : (
                    <span className="font-mono text-lg text-[#7c8290]">0.00</span>
                  )}
                </div>
                {batchSummary.hasMixedCurrencies && (
                  <p className="mt-1 text-[11px] text-amber-400/90">
                    Monedas distintas detectadas; se muestran separadas.
                  </p>
                )}
              </div>

              <div className="bg-[#14171c] px-4 py-3">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#7c8290]">
                  Documentos procesados
                </p>
                <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-white">
                  {docs.length}
                </p>
                <p className="text-[11px] text-[#7c8290]">
                  {file ? file.name : "Documento de muestra"}
                </p>
              </div>

              <div className="bg-[#14171c] px-4 py-3">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#7c8290]">
                  Estado de aceptación
                </p>
                <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-emerald-400">
                  {approvedCount} / {docs.length} aceptadas
                </p>
                <p className="text-[11px] text-[#7c8290]">
                  Editar un campo reinicia la aceptación de esa factura
                </p>
              </div>
            </div>

            <DropZone
              compact
              disabled={loading}
              onFileSelected={processFile}
              onReject={setErrorMsg}
            />

            {docs.length > 1 && (
              <BatchTray
                docs={docs}
                activeIndex={activeIndex}
                approvedByIndex={approvedByIndex}
                onSelect={setActiveIndex}
              />
            )}

            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
              <div className="lg:col-span-5 lg:sticky lg:top-5">
                <DocumentPreview file={file} samplePreview={samplePreview} />
              </div>

              <div className="space-y-4 lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#252830] pb-3">
                  <div>
                    <span className="font-mono text-[11px] text-amber-400 tabular-nums">
                      DOC {activeIndex + 1} / {docs.length}
                    </span>
                    <h2 className="text-base font-medium text-white">
                      {currentDoc.issuer || "Emisor sin identificar"}
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleToggleApproveCurrent}
                      className={`cursor-pointer rounded px-4 py-1.5 text-xs font-semibold tracking-wide transition ${currentApproved
                          ? "bg-emerald-500 text-slate-950 ring-2 ring-emerald-400/40 hover:bg-emerald-400"
                          : "bg-amber-400 text-slate-950 hover:bg-amber-300"
                        }`}
                    >
                      {currentApproved ? "✓ Aceptado" : "Aceptar"}
                    </button>

                    {!validation.isValid && !currentApproved && (
                      <span className="font-mono text-[11px] text-rose-400">
                        Con alertas
                      </span>
                    )}

                    <ExportToolbar
                      doc={currentDoc}
                      validation={validation}
                      approved={currentApproved}
                    />
                  </div>
                </div>

                <ValidationPanel validation={validation} />

                <ReviewEditor
                  doc={currentDoc}
                  onChange={handleUpdateCurrentDoc}
                />
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}