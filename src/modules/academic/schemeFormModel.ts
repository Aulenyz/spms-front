import {EvaluationScheme, EvaluationSchemeRequest, ScoreRounding} from "../../domain/model/academic/EvaluationScheme.ts";
import {EvaluationSchemeFormValues} from "../../schemas/EvaluationSchemeSchema.ts";

export const toFormValues = (scheme: EvaluationScheme): EvaluationSchemeFormValues => ({
    formulaType: scheme.formulaType,
    scaleMin: scheme.scaleMin ?? null,
    scaleMax: scheme.scaleMax ?? null,
    minPassing: scheme.minPassing ?? null,
    rounding: scheme.rounding ?? "HALF_UP",
    roundingDecimals: scheme.roundingDecimals ?? 0,
    groupWeights: (scheme.groupWeights ?? []).map((group) => ({competencies: group.competencies, weight: group.weight})),
    recoveryMode: scheme.recoveryMode ?? "REPLACE",
    completivaGradeWeight: scheme.completivaGradeWeight ?? null,
    completivaExamWeight: scheme.completivaExamWeight ?? null,
    extraGradeWeight: scheme.extraGradeWeight ?? null,
    extraExamWeight: scheme.extraExamWeight ?? null,
    minAttendancePct: scheme.minAttendancePct ?? null,
    tardiesPerAbsence: scheme.tardiesPerAbsence ?? null,
    failAreasRepeat: scheme.failAreasRepeat ?? null,
    noRepeatGrades: [...(scheme.noRepeatGrades ?? [])].sort((a, b) => a - b),
    validated: Boolean(scheme.validated),
});

/** Lo que el esquema cualitativo o por media no usa se envía vacío para que la API no lo rechace. */
export const toRequest = (values: EvaluationSchemeFormValues): EvaluationSchemeRequest => {
    const qualitative = values.formulaType === "QUALITATIVE";
    const grouped = values.formulaType === "WEIGHTED_COMPETENCY_GROUPS";
    return {
        formulaType: values.formulaType,
        scaleMin: qualitative ? null : values.scaleMin,
        scaleMax: qualitative ? null : values.scaleMax,
        minPassing: qualitative ? null : values.minPassing,
        rounding: values.rounding,
        roundingDecimals: values.rounding === "NONE" ? 0 : values.roundingDecimals ?? 0,
        groupWeights: grouped ? values.groupWeights.map((group) => ({competencies: group.competencies ?? 0, weight: group.weight ?? 0})) : [],
        recoveryMode: values.recoveryMode,
        completivaGradeWeight: values.completivaGradeWeight,
        completivaExamWeight: values.completivaExamWeight,
        extraGradeWeight: values.extraGradeWeight,
        extraExamWeight: values.extraExamWeight,
        minAttendancePct: values.minAttendancePct,
        tardiesPerAbsence: values.tardiesPerAbsence,
        failAreasRepeat: values.failAreasRepeat,
        noRepeatGrades: values.noRepeatGrades,
        validated: values.validated,
    };
};

/** Convierte el texto de un campo numérico: vacío es "sin valor". */
export const num = {setValueAs: (value: unknown) => value === "" || value == null ? null : Number(value)};

export const round2 = (value: number) => Math.round(value * 100) / 100;

/** Número con coma decimal, sin ceros de más. */
export const formatNumber = (value: number | null | undefined, maxDecimals = 2) =>
    value == null ? "—" : value.toLocaleString("es", {maximumFractionDigits: maxDecimals});

/** Cómo queda una nota con el redondeo elegido (mismas reglas que la API). */
export const applyRounding = (value: number, rounding: ScoreRounding, decimals: number) => {
    if (rounding === "NONE") return Math.round(value * 10000) / 10000;
    const factor = 10 ** decimals;
    const scaled = Math.round(value * factor * 1e6) / 1e6;
    const rounded = rounding === "UP" ? Math.ceil(scaled) : rounding === "DOWN" ? Math.floor(scaled) : Math.round(scaled);
    return rounded / factor;
};

/** Competencias que cubre cada grupo: [{from: 1, to: 4}, {from: 5, to: 7}]. */
export const groupRanges = (groups: Array<{competencies?: number | null} | undefined>) => {
    let next = 1;
    return groups.map((group) => {
        const count = Number(group?.competencies) > 0 ? Number(group?.competencies) : 0;
        const range = {from: next, to: next + count - 1, count};
        next += count;
        return range;
    });
};
