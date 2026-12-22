import {EducationLevel} from "./Academic.ts";

export type FormulaType = "PERIOD_MEAN_COMPETENCY_MEAN" | "WEIGHTED_COMPETENCY_GROUPS" | "QUALITATIVE";
export type ScoreRounding = "NONE" | "HALF_UP" | "UP" | "DOWN";
export type RecoveryMode = "REPLACE" | "ADD";

export const FormulaTypeLabel: Record<FormulaType, string> = {
    PERIOD_MEAN_COMPETENCY_MEAN: "Promedio simple",
    WEIGHTED_COMPETENCY_GROUPS: "Promedio con pesos por grupos",
    QUALITATIVE: "Cualitativa",
};

export const ScoreRoundingLabel: Record<ScoreRounding, string> = {
    NONE: "Sin redondeo",
    HALF_UP: "Al número más cercano",
    UP: "Siempre hacia arriba",
    DOWN: "Siempre hacia abajo",
};

export const RecoveryModeLabel: Record<RecoveryMode, string> = {
    REPLACE: "Reemplaza la nota del período",
    ADD: "Se suma a la nota del período",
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
