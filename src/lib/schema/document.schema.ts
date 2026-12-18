import { z } from "zod";

export const DocumentTypeSchema = z.enum(["invoice", "receipt", "unknown"]);

export const LineItemSchema = z.object({
    description: z.string().min(1),
    quantity: z.number().nonnegative().nullable(),
    unitPrice: z.number().nonnegative().nullable(),
    lineTotal: z.number().nonnegative().nullable(),
});

export const ExtractedDocumentSchema = z.object({
    documentType: DocumentTypeSchema,
    documentNumber: z.string().nullable(), // Clave para facturas
    issuer: z.string().nullable(),         // Emisor / Comercio
    recipient: z.string().nullable(),      // Receptor (principalmente facturas)
    issueDate: z.string().nullable(),      // Formato YYYY-MM-DD cuando sea posible
    currency: z.string().nullable(),       // Ej. USD, EUR, VES
    subtotal: z.number().nonnegative().nullable(),
    tax: z.number().nonnegative().nullable(),
    total: z.number().nonnegative().nullable(),
    items: z.array(LineItemSchema).default([]),
});

export const ValidationIssueSchema = z.object({
    code: z.string(),
    severity: z.enum(["error", "warning"]),
    field: z.string().optional(),
    message: z.string(),
});

export const ValidationReportSchema = z.object({
    isValid: z.boolean(),
    issues: z.array(ValidationIssueSchema),
    fingerprint: z.string(),
});

export type LineItem = z.infer<typeof LineItemSchema>;
export type ExtractedDocument = z.infer<typeof ExtractedDocumentSchema>;
export type ValidationIssue = z.infer<typeof ValidationIssueSchema>;
export type ValidationReport = z.infer<typeof ValidationReportSchema>;