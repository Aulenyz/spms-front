import {apiErrorMessage, apiFieldErrors} from "../../utils/apiError.ts";

export type ExcuseField = "courseId" | "studentId" | "startDate" | "endDate" | "reason" | "support";

export type ExcuseFailure = {
    /** Mensaje por campo, para mostrarlo junto al campo. */
    fields: Partial<Record<ExcuseField, string>>;
    /** Mensaje general (siempre presente) para el aviso del formulario. */
    message: string;
};

const FIELD_ALIASES: Record<string, ExcuseField> = {supportUrl: "support"};
const KNOWN: ExcuseField[] = ["courseId", "studentId", "startDate", "endDate", "reason", "support"];

/** Campo al que se refiere un mensaje de la API que no trae campo (400 de reglas de negocio y 409). */
const fieldOfMessage = (message: string): ExcuseField | undefined => {
    const text = message.toLowerCase();
    if (text.includes("fecha final")) return "endDate";
    if (text.includes("fecha") || text.includes("año escolar") || text.includes("cruza")) return "startDate";
    if (text.includes("matrícula") || text.includes("retirado") || text.includes("estudiante")) return "studentId";
    if (text.includes("soporte")) return "support";
    return undefined;
};

/** Traduce un error 400/409 de `/absence-excuses` a mensajes por campo y un mensaje general. */
export const excuseFailure = (error: unknown, fallback: string): ExcuseFailure => {
    const message = apiErrorMessage(error, fallback);
    const fields: ExcuseFailure["fields"] = {};
    for (const [name, text] of Object.entries(apiFieldErrors(error))) {
        const field = FIELD_ALIASES[name] ?? (KNOWN as string[]).find((key) => key === name);
        if (field) fields[field as ExcuseField] ??= text;
    }
    if (Object.keys(fields).length === 0) {
        const field = fieldOfMessage(message);
        if (field) fields[field] = message;
    }
    return {fields, message};
};

export const errorStatus = (error: unknown): number | undefined =>
    typeof error === "object" && error !== null ? (error as { status?: number }).status : undefined;
