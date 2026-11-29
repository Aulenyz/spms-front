import {apiErrorCode, apiErrorDetails, apiErrorMessage} from "../../utils/apiError.ts";

export type AiErrorCode = "AI_DISABLED" | "AI_LIMIT" | "AI_UNAVAILABLE";

export type AiNotice = {
    code: AiErrorCode | null;
    message: string;
    /** Si tiene sentido volver a intentarlo sin cambiar nada. */
    retryable: boolean;
};

/** "hoy a las 12:00 a. m.", "mañana a las 12:00 a. m." o la fecha si queda más lejos; nulo si no es una fecha válida. */
export const resetTimeLabel = (resetsAt: unknown, now: Date = new Date()): string | null => {
    if (typeof resetsAt !== "string") return null;
    const date = new Date(resetsAt);
    if (Number.isNaN(date.getTime())) return null;
    const time = date.toLocaleTimeString("es-DO", {hour: "numeric", minute: "2-digit"});
    const startOfDay = (value: Date) => new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime();
    const days = Math.round((startOfDay(date) - startOfDay(now)) / 86_400_000);
    if (days === 0) return `hoy a las ${time}`;
    if (days === 1) return `mañana a las ${time}`;
    return `el ${date.toLocaleDateString("es-DO", {day: "numeric", month: "long"})} a las ${time}`;
};

/** Convierte el error de una llamada a la IA en el aviso que se muestra; `fallback` es para errores sin código. */
export const describeAiError = (error: unknown, fallback: string): AiNotice => {
    switch (apiErrorCode(error)) {
        case "AI_DISABLED":
            return {code: "AI_DISABLED", message: "La IA fue desactivada para esta organización.", retryable: false};
        case "AI_LIMIT": {
            const when = resetTimeLabel(apiErrorDetails(error).resetsAt);
            return {
                code: "AI_LIMIT",
                message: `Se alcanzó el límite de uso de la IA. ${when ? `Se reinicia ${when}. ` : ""}Mientras tanto puedes escribirlo a mano.`,
                retryable: false,
            };
        }
        case "AI_UNAVAILABLE":
            return {code: "AI_UNAVAILABLE", message: "La IA no está disponible en este momento. Reintenta o escríbelo a mano.", retryable: true};
        default:
            return {code: null, message: apiErrorMessage(error, fallback), retryable: true};
    }
};
