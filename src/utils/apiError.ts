/** Error que rechaza BaseService cuando la API responde con un estado no exitoso. */
export type ApiError = {
    status?: number;
    message?: string;
    errors?: { field?: string; message?: string }[];
    errorCode?: string;
    details?: Record<string, unknown>;
};

const asApiError = (error: unknown): ApiError =>
    typeof error === "object" && error !== null ? error as ApiError : {};

/** La API respondió que el registro no existe. */
export const isNotFound = (error: unknown): boolean => asApiError(error).status === 404;

/** La API no permite la operación al usuario. */
export const isForbidden = (error: unknown): boolean => asApiError(error).status === 403;

/** Mensaje legible del error; usa `fallback` si la API no envió uno. */
export const apiErrorMessage = (error: unknown, fallback: string): string => {
    const {message} = asApiError(error);
    return typeof message === "string" && message.trim() ? message.trim() : fallback;
};

/** Errores de validación de la API por campo (el nombre del campo es el último tramo del código). */
export const apiFieldErrors = (error: unknown): Record<string, string> => {
    const result: Record<string, string> = {};
    for (const item of asApiError(error).errors ?? []) {
        if (!item?.field || !item.message) continue;
        const name = item.field.split(".").pop() ?? item.field;
        result[name] ??= item.message;
    }
    return result;
};

export const apiErrorCode = (error: unknown): string | undefined => asApiError(error).errorCode;
export const apiErrorDetails = (error: unknown): Record<string, unknown> => asApiError(error).details ?? {};

/** Mensaje del error; si la API envió errores de validación por campo, el primero de ellos. */
export const apiErrorDetail = (error: unknown, fallback: string): string =>
    Object.values(apiFieldErrors(error))[0] ?? apiErrorMessage(error, fallback);
