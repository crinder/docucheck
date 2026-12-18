import type { ExtractedDocument } from "@/lib/schema/document.schema";

export interface CurrencyTotal {
    currency: string;
    totalCents: number;
    total: number;
    count: number;
}

export function summarizeBatchTotals(docs: ExtractedDocument[]): {
    byCurrency: CurrencyTotal[];
    hasMixedCurrencies: boolean;
} {
    const map = new Map<string, { cents: number; count: number }>();

    for (const doc of docs) {
        if (doc.total === null || Number.isNaN(doc.total)) continue;
        const key = (doc.currency ?? "N/A").trim().toUpperCase() || "N/A";
        const cents = Math.round(doc.total * 100);
        const current = map.get(key) ?? { cents: 0, count: 0 };
        current.cents += cents;
        current.count += 1;
        map.set(key, current);
    }

    const byCurrency: CurrencyTotal[] = Array.from(map.entries()).map(
        ([currency, { cents, count }]) => ({
            currency,
            totalCents: cents,
            total: cents / 100,
            count,
        })
    );

    const distinctCurrencies = new Set(
        byCurrency.filter((c) => c.currency !== "N/A").map((c) => c.currency)
    );

    return {
        byCurrency,
        hasMixedCurrencies: distinctCurrencies.size > 1,
    };
}