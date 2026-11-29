import {EducationLevel} from "./Academic.ts";

export type FormulaType = "PERIOD_MEAN_COMPETENCY_MEAN" | "WEIGHTED_COMPETENCY_GROUPS" | "QUALITATIVE";
export type ScoreRounding = "NONE" | "HALF_UP" | "UP" | "DOWN";
export type RecoveryMode = "REPLACE" | "ADD";

export const FormulaTypeLabel: Record<FormulaType, string> = {
    PERIOD_MEAN_COMPETENCY_MEAN: "Media de períodos y de competencias",
    WEIGHTED_COMPETENCY_GROUPS: "Media ponderada por grupos de competencias",
    QUALITATIVE: "Cualitativa (sin nota numérica)",
};

export const ScoreRoundingLabel: Record<ScoreRounding, string> = {
    NONE: "Sin redondeo",
    HALF_UP: "Al más cercano",
    UP: "Hacia arriba",
    DOWN: "Hacia abajo",
};

export const RecoveryModeLabel: Record<RecoveryMode, string> = {
    REPLACE: "La nota de recuperación reemplaza la del período",
    ADD: "La nota de recuperación se suma a la del período (hasta el tope de la escala)",
};

/** Grupo de competencias consecutivas y el porcentaje que pesa en la nota final. */
export interface GroupWeight {
    competencies: number;
    weight: number;
}

export interface EvaluationScheme {
    id: number;
    educationLevel: EducationLevel;
    formulaType: FormulaType;
    minPassing?: number | null;
    scaleMin?: number | null;
    scaleMax?: number | null;
    rounding?: ScoreRounding | null;
    roundingDecimals?: number | null;
    groupWeights?: GroupWeight[] | null;
    recoveryMode?: RecoveryMode | null;
    completivaGradeWeight?: number | null;
    completivaExamWeight?: number | null;
    extraGradeWeight?: number | null;
    extraExamWeight?: number | null;
    minAttendancePct?: number | null;
    tardiesPerAbsence?: number | null;
    failAreasRepeat?: number | null;
    noRepeatGrades?: number[] | null;
    /** Si el colegio confirmó estos valores contra la ordenanza vigente. */
    validated?: boolean | null;
}

export type EvaluationSchemeRequest = Omit<EvaluationScheme, "id" | "educationLevel"> & {validated: boolean};
