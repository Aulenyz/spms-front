import {EducationLevelCode} from "../../domain/model/academic/Academic.ts";
import {EvaluationScheme} from "../../domain/model/academic/EvaluationScheme.ts";
import {EvaluationSchemeFormValues} from "../../schemas/EvaluationSchemeSchema.ts";
import {SchemeTabKey} from "./schemeSummary.ts";

export type SchemeSection = { key: SchemeTabKey; label: string; icon: string; description: string };

const SECTIONS: Record<SchemeTabKey, SchemeSection> = {
    validation: {key: "validation", label: "Validación", icon: "fa-circle-check", description: "Confirma que estos valores coinciden con la normativa vigente."},
    grading: {key: "grading", label: "Cálculo de notas", icon: "fa-calculator", description: "Cómo se obtiene la nota final y desde cuál se aprueba."},
    recovery: {key: "recovery", label: "Recuperaciones", icon: "fa-rotate-left", description: "Qué pasa cuando un estudiante no alcanza la nota."},
    attendance: {key: "attendance", label: "Asistencia", icon: "fa-calendar-check", description: "Cuánta asistencia se exige y cómo cuentan las tardanzas."},
    promotion: {key: "promotion", label: "Promoción", icon: "fa-graduation-cap", description: "Cuándo un estudiante repite el grado."},
};

/** En el nivel inicial no hay notas: el cálculo se llama «Evaluación». */
const labelFor = (key: SchemeTabKey, level: EducationLevelCode) =>
    key === "grading" && level === "INITIAL" ? "Evaluación" : SECTIONS[key].label;

export const hasSecondChances = (scheme: Pick<EvaluationScheme, "completivaGradeWeight" | "completivaExamWeight" | "extraGradeWeight" | "extraExamWeight">) =>
    [scheme.completivaGradeWeight, scheme.completivaExamWeight, scheme.extraGradeWeight, scheme.extraExamWeight].some((value) => value != null);

/** Completiva y extraordinaria existen en Secundaria y Técnico; en los demás niveles solo si ya se configuraron. */
export const usesSecondChances = (level: EducationLevelCode, scheme: EvaluationScheme | EvaluationSchemeFormValues) =>
    level === "SECONDARY" || level === "TECHNICAL" || hasSecondChances(scheme);

/** Grados en los que el nivel permite marcar «sin repitencia». */
export const gradesOf = (level: EducationLevelCode, selected: number[]) => {
    const base = level === "TECHNICAL" ? [4, 5, 6] : [1, 2, 3, 4, 5, 6];
    return [...new Set([...base, ...selected])].sort((a, b) => a - b);
};

/**
 * Secciones que aplican a un nivel. Una sección que normalmente no aplica sigue visible cuando el esquema ya
 * tiene valores en ella, para que nada configurado quede oculto.
 */
export const sectionsFor = (level: EducationLevelCode, scheme: EvaluationScheme): SchemeSection[] => {
    const keys: SchemeTabKey[] = ["grading"];
    if (level !== "INITIAL" || hasSecondChances(scheme)) keys.push("recovery");
    keys.push("attendance");
    if (level !== "INITIAL" || scheme.failAreasRepeat != null || (scheme.noRepeatGrades ?? []).length > 0) keys.push("promotion");
    keys.push("validation");
    return keys.map((key) => ({...SECTIONS[key], label: labelFor(key, level)}));
};
