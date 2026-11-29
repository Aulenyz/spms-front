import {FormulaType, RecoveryMode, ScoreRounding} from "../academic/EvaluationScheme.ts";

/** Estado de la planilla de una materia en un período. */
export type SheetStatus = "OPEN" | "LOCKED" | "PUBLISHED";

export const SheetStatusLabel: Record<SheetStatus, string> = {
    OPEN: "Abierta",
    LOCKED: "Período bloqueado",
    PUBLISHED: "Publicada",
};

/** Período de calificación con sus fechas límite y su bloqueo (yyyy-mm-dd; `lockedAt` es un instante ISO). */
export interface GradePeriodRef {
    id: number;
    code: string;
    name: string;
    startsAt: string;
    endsAt: string;
    recoveryDeadline?: string | null;
    reportDate?: string | null;
    lockedAt?: string | null;
}

export interface SheetScheme {
    id: number;
    formulaType: FormulaType;
    scaleMin?: number | null;
    scaleMax?: number | null;
    minPassing?: number | null;
    recoveryMode?: RecoveryMode | null;
    rounding?: ScoreRounding | null;
    roundingDecimals?: number | null;
    validated: boolean;
}

export interface SheetCompetency {
    id: number;
    code: string;
    description: string;
    position?: number | null;
    weightGroup?: number | null;
    isDefault: boolean;
}

/** Celda estudiante x CE: nota, NE (no evaluado) o recuperación (RP). */
export interface SheetCell {
    competencyId: number;
    score?: number | null;
    notEvaluated: boolean;
    recoveryScore?: number | null;
    version?: number | null;
}

export interface SheetStudent {
    studentId: number;
    enrollmentId: number;
    document?: string | null;
    firstname?: string | null;
    lastname?: string | null;
    grades: SheetCell[];
}

export interface CompetencySheet {
    assignmentId: number;
    course: { id: number; name: string; division?: string | null };
    subject: { id: number; name: string; code?: string | null };
    period: GradePeriodRef;
    status: SheetStatus;
    editable: boolean;
    recoveryOpen: boolean;
    publishedAt?: string | null;
    publishedBy?: string | null;
    scheme: SheetScheme;
    competencies: SheetCompetency[];
    students: SheetStudent[];
}

export type AreaStatus = "PASSED" | "FAILED";

export interface FinalGradesArea {
    assignmentId: number;
    subjectId: number;
    subjectName: string;
    subjectCode?: string | null;
    competencies: string[];
}

export interface FinalAreaResult {
    assignmentId: number;
    score?: number | null;
    status?: AreaStatus | null;
    /** Nota y situación provisionales: faltan notas, hay períodos sin publicar o la configuración no cuadra. */
    partial: boolean;
    reasons: string[];
}

export interface FinalGradesStudent {
    studentId: number;
    enrollmentId: number;
    document?: string | null;
    firstname?: string | null;
    lastname?: string | null;
    failedAreas: number;
    areas: FinalAreaResult[];
}

export interface FinalGrades {
    course: { id: number; name: string; division?: string | null };
    scheme: {
        id: number;
        formulaType: FormulaType;
        scaleMin?: number | null;
        scaleMax?: number | null;
        minPassing?: number | null;
        validated: boolean;
    };
    periods: { id: number; code: string; name: string }[];
    areas: FinalGradesArea[];
    students: FinalGradesStudent[];
}

export interface PeriodDeadlinesRequest {
    recoveryDeadline: string | null;
    reportDate: string | null;
}
