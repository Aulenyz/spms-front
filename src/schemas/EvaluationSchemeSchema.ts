import {array, boolean, InferType, mixed, number, object, TestContext, ValidationError} from "yup";
import {FormulaType, RecoveryMode, ScoreRounding} from "../domain/model/academic/EvaluationScheme.ts";

export const MAX_GROUPS = 20;
export const MAX_GRADE_ORDINAL = 6;
export const MAX_SCALE = 1000;

const FORMULAS: FormulaType[] = ["PERIOD_MEAN_COMPETENCY_MEAN", "WEIGHTED_COMPETENCY_GROUPS", "QUALITATIVE"];
const ROUNDINGS: ScoreRounding[] = ["NONE", "HALF_UP", "UP", "DOWN"];
const RECOVERIES: RecoveryMode[] = ["REPLACE", "ADD"];

/** Campos de texto numérico: vacío es "sin valor". */
const numeric = () => number().nullable().defined()
    .transform((value, original) => original === "" || original == null || Number.isNaN(value) ? null : value)
    .typeError("Debe ser un número.")
    .test("two-decimals", "Admite como máximo 2 decimales.",
        (value) => value == null || Math.abs(value * 100 - Math.round(value * 100)) < 1e-6);

const percentage = () => numeric()
    .test("percentage", "Debe estar entre 0 y 100.", (value) => value == null || (value >= 0 && value <= 100));

const whole = (max: number) => number().nullable().defined()
    .transform((value, original) => original === "" || original == null || Number.isNaN(value) ? null : value)
    .typeError("Debe ser un número entero.")
    .test("whole", `Debe ser un entero entre 1 y ${max}.`, (value) => value == null || (Number.isInteger(value) && value >= 1 && value <= max));

const sumsTo100 = (a: number | null, b: number | null) => Math.abs((a ?? 0) + (b ?? 0) - 100) < 1e-6;

export const evaluationSchemeSchema = object({
    formulaType: mixed<FormulaType>().oneOf(FORMULAS, "Elige una fórmula.").required("Elige una fórmula."),
    scaleMin: numeric(),
    scaleMax: numeric(),
    minPassing: numeric(),
    rounding: mixed<ScoreRounding>().oneOf(ROUNDINGS).required(),
    roundingDecimals: number().nullable().defined()
        .transform((value, original) => original === "" || original == null || Number.isNaN(value) ? null : value)
        .test("decimals", "Debe ser 0, 1 o 2.", (value) => value == null || (Number.isInteger(value) && value >= 0 && value <= 2)),
    groupWeights: array(object({
        competencies: whole(100),
        weight: numeric(),
    })).defined(),
    recoveryMode: mixed<RecoveryMode>().oneOf(RECOVERIES).required(),
    completivaGradeWeight: percentage(),
    completivaExamWeight: percentage(),
    extraGradeWeight: percentage(),
    extraExamWeight: percentage(),
    minAttendancePct: percentage(),
    tardiesPerAbsence: whole(20),
    failAreasRepeat: whole(30),
    noRepeatGrades: array(number().required()).defined(),
    validated: boolean().required(),
})
    // Reglas entre campos: las mismas que revisa la API, para avisar antes de enviar.
    .test("scale-required", "La escala es obligatoria.", (value, ctx) => {
        if (value.formulaType === "QUALITATIVE") return true;
        const missing = (["scaleMin", "scaleMax", "minPassing"] as const).find((field) => value[field] == null);
        return missing ? ctx.createError({path: missing, message: "Este valor es obligatorio."}) : true;
    })
    .test("scale-range", "", (value, ctx) => {
        if (value.formulaType === "QUALITATIVE" || value.scaleMin == null || value.scaleMax == null) return true;
        if (value.scaleMin < 0) return ctx.createError({path: "scaleMin", message: "La escala no puede empezar por debajo de 0."});
        if (value.scaleMax <= value.scaleMin) return ctx.createError({path: "scaleMax", message: "El máximo debe ser mayor que el mínimo."});
        if (value.scaleMax > MAX_SCALE) return ctx.createError({path: "scaleMax", message: `El máximo no puede pasar de ${MAX_SCALE}.`});
        return true;
    })
    .test("passing-in-scale", "", (value, ctx) => {
        if (value.formulaType === "QUALITATIVE" || value.minPassing == null || value.scaleMin == null || value.scaleMax == null) return true;
        return value.minPassing < value.scaleMin || value.minPassing > value.scaleMax
            ? ctx.createError({path: "minPassing", message: "La nota mínima debe estar dentro de la escala."})
            : true;
    })
    .test("groups", "", (value, ctx) => {
        if (value.formulaType !== "WEIGHTED_COMPETENCY_GROUPS") return true;
        const groups = value.groupWeights;
        if (groups.length === 0) return ctx.createError({path: "groupWeights", message: "Agrega al menos un grupo de competencias."});
        if (groups.length > MAX_GROUPS) return ctx.createError({path: "groupWeights", message: `Máximo ${MAX_GROUPS} grupos.`});
        const incomplete = groups.findIndex((group) => group.competencies == null || group.weight == null || group.weight <= 0 || group.weight > 100);
        if (incomplete >= 0) {
            const group = groups[incomplete];
            return group.competencies == null
                ? ctx.createError({path: `groupWeights.${incomplete}.competencies`, message: "Indica las competencias."})
                : ctx.createError({path: `groupWeights.${incomplete}.weight`, message: "El peso debe ser mayor que 0 y no pasar de 100."});
        }
        const total = groups.reduce((sum, group) => sum + (group.weight ?? 0), 0);
        return Math.abs(total - 100) > 1e-6
            ? ctx.createError({path: "groupWeights", message: `Los pesos deben sumar 100 y suman ${Math.round(total * 100) / 100}.`})
            : true;
    })
    .test("completiva", "", (value, ctx) => pairError(ctx, value.completivaGradeWeight, value.completivaExamWeight, "completivaGradeWeight", "completiva"))
    .test("extra", "", (value, ctx) => pairError(ctx, value.extraGradeWeight, value.extraExamWeight, "extraGradeWeight", "extraordinaria"))
    .test("no-repeat", "", (value, ctx) => {
        const invalid = value.noRepeatGrades.some((grade) => !Number.isInteger(grade) || grade < 1 || grade > MAX_GRADE_ORDINAL);
        return invalid ? ctx.createError({path: "noRepeatGrades", message: `Los grados deben estar entre 1 y ${MAX_GRADE_ORDINAL}.`}) : true;
    });

function pairError(ctx: TestContext, grade: number | null, exam: number | null, path: string, name: string): true | ValidationError {
    if (grade == null && exam == null) return true;
    if (grade == null || exam == null) return ctx.createError({path, message: `Los pesos de la nota final y del examen de la ${name} van juntos.`});
    return sumsTo100(grade, exam) ? true : ctx.createError({path, message: `Los pesos de la ${name} deben sumar 100.`});
}

export type EvaluationSchemeFormValues = InferType<typeof evaluationSchemeSchema>;
