import {CompetencySheet, SheetCell} from "../../../domain/model/course/CompetencyGrades.ts";
import {downloadFile} from "../../../utils/Files.ts";

export const gradeKeys = {
    all: (courseId: string | number) => ["courses", "grades", String(courseId)] as const,
    sheet: (courseId: string | number, periodId: number | null, assignmentId: number | null) =>
        ["courses", "grades", String(courseId), "sheet", periodId, assignmentId] as const,
    finals: (courseId: string | number) => ["courses", "grades", String(courseId), "finals"] as const,
};

/** "P2 · Segundo período"; si el nombre no agrega nada, solo el código. */
export const periodLabel = ({code, name}: { code: string; name?: string | null }): string =>
    name && name.trim() !== code ? `${code} · ${name}` : code;

export const studentFullName = (student: { firstname?: string | null; lastname?: string | null }): string =>
    [student.lastname, student.firstname].filter(Boolean).join(", ") || "Estudiante";

export const formatScore = (value?: number | null): string =>
    value == null ? "" : new Intl.NumberFormat("es", {maximumFractionDigits: 2}).format(value);

/**
 * Nota que cuenta de una celda: con recuperación, la RP reemplaza la nota o se suma (hasta el máximo de la escala)
 * según el esquema. Sin nota (vacía o NE) no hay resultado.
 */
export const effectiveScore = (cell: SheetCell | undefined, scheme: CompetencySheet["scheme"]): number | null => {
    if (!cell || cell.notEvaluated || cell.score == null) return null;
    if (cell.recoveryScore == null) return cell.score;
    if (scheme.recoveryMode === "ADD") {
        const sum = cell.score + cell.recoveryScore;
        return scheme.scaleMax == null ? sum : Math.min(sum, scheme.scaleMax);
    }
    return cell.recoveryScore;
};

export type CellResult = "PASSED" | "FAILED" | "NONE";

export const cellResult = (score: number | null, minPassing?: number | null): CellResult => {
    if (score == null || minPassing == null) return "NONE";
    return score >= minPassing ? "PASSED" : "FAILED";
};

const csvCell = (value: string | number | null | undefined): string => {
    const text = value == null ? "" : String(value);
    // Evita que una hoja de cálculo interprete el texto como fórmula.
    const safe = /^[=+@-]/.test(text) && Number.isNaN(Number(text)) ? `'${text}` : text;
    return /[",\n;]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

/** Descarga un CSV (con BOM para que Excel respete los acentos). */
export const downloadCsv = (rows: Array<Array<string | number | null | undefined>>, fileName: string) => {
    const content = "﻿" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
    downloadFile(new Blob([content], {type: "text/csv;charset=utf-8"}), fileName);
};
