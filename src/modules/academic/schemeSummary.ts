import {EvaluationSchemeFormValues} from "../../schemas/EvaluationSchemeSchema.ts";
import {applyRounding, formatNumber, groupRanges} from "./schemeFormModel.ts";

export type SchemeTabKey = "validation" | "grading" | "recovery" | "attendance" | "promotion";

export type SummaryLine = { tab: Exclude<SchemeTabKey, "validation">; icon: string; title: string; text: string[] };

const ordinals = (grades: number[]) => grades.map((grade) => `${grade}.º`).join(", ").replace(/, ([^,]*)$/, " y $1");

/** Describe en lenguaje simple lo que el esquema (con los valores actuales del formulario) hace. */
export const describeScheme = (values: EvaluationSchemeFormValues): SummaryLine[] => {
    const qualitative = values.formulaType === "QUALITATIVE";
    const grouped = values.formulaType === "WEIGHTED_COMPETENCY_GROUPS";

    const calculation: string[] = [];
    if (qualitative) {
        calculation.push("No hay nota numérica: cada competencia se evalúa con niveles descriptivos (por ejemplo logrado, en proceso, iniciado).");
    } else if (grouped) {
        const ranges = groupRanges(values.groupWeights);
        calculation.push("La nota de cada asignatura se calcula por grupos de competencias, y cada grupo vale un porcentaje de la nota final:");
        values.groupWeights.forEach((group, index) => {
            const range = ranges[index];
            if (range.count > 0) calculation.push(`${range.count === 1 ? `Competencia ${range.from}` : `Competencias ${range.from} a ${range.to}`}: ${formatNumber(group?.weight)} %`);
        });
    } else {
        calculation.push("La nota de cada asignatura es el promedio de sus competencias, y cada competencia es el promedio de sus períodos. Todo pesa igual.");
    }
    if (!qualitative) {
        calculation.push(`Las notas van de ${formatNumber(values.scaleMin)} a ${formatNumber(values.scaleMax)} y se aprueba con ${formatNumber(values.minPassing)} o más.`);
    }
    const example = 84.567;
    if (!qualitative) calculation.push(values.rounding === "NONE"
        ? "Las notas no se redondean (se conservan hasta 4 decimales)."
        : `Las notas se redondean ${values.rounding === "HALF_UP" ? "al número más cercano" : values.rounding === "UP" ? "siempre hacia arriba" : "siempre hacia abajo"}, con ${values.roundingDecimals ? `${values.roundingDecimals} decimal${values.roundingDecimals === 1 ? "" : "es"}` : "0 decimales"} (${formatNumber(example, 3)} queda como ${formatNumber(applyRounding(example, values.rounding, values.roundingDecimals ?? 0))}).`);

    const recovery: string[] = [values.recoveryMode === "ADD"
        ? "Si un estudiante recupera un período, la nota de la recuperación se suma a la del período (sin pasar del máximo de la escala)."
        : "Si un estudiante recupera un período, la nota de la recuperación reemplaza a la del período."];
    recovery.push(values.completivaGradeWeight != null && values.completivaExamWeight != null
        ? `Completiva: ${formatNumber(values.completivaGradeWeight)} % nota final del año + ${formatNumber(values.completivaExamWeight)} % examen.`
        : "No hay completiva.");
    recovery.push(values.extraGradeWeight != null && values.extraExamWeight != null
        ? `Extraordinaria: ${formatNumber(values.extraGradeWeight)} % nota final del año + ${formatNumber(values.extraExamWeight)} % examen.`
        : "No hay evaluación extraordinaria.");

    const attendance = [values.minAttendancePct != null || values.tardiesPerAbsence != null
        ? `Se exige al menos ${formatNumber(values.minAttendancePct ?? 80)} % de asistencia y ${formatNumber(values.tardiesPerAbsence ?? 3)} tardanzas cuentan como 1 ausencia.`
        : "No se definió una regla propia: se usa la general del sistema (80 % de asistencia y 3 tardanzas = 1 ausencia)."];

    const promotion = [values.failAreasRepeat != null
        ? `Con ${values.failAreasRepeat} o más asignaturas reprobadas el estudiante repite el grado; con menos (pero al menos una) queda como repitente condicional.`
        : "Cualquier asignatura reprobada hace que el estudiante repita el grado."];
    promotion.push(values.noRepeatGrades.length > 0
        ? `En ${ordinals(values.noRepeatGrades)} no hay repitencia: el estudiante siempre se promueve.`
        : "Todos los grados pueden repetir.");

    return [
        {tab: "grading", icon: "fa-calculator", title: "Cálculo de notas", text: calculation},
        {tab: "recovery", icon: "fa-rotate-left", title: "Recuperaciones", text: recovery},
        {tab: "attendance", icon: "fa-calendar-check", title: "Asistencia", text: attendance},
        {tab: "promotion", icon: "fa-graduation-cap", title: "Promoción de grado", text: promotion},
    ];
};
