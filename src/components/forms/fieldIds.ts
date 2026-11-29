import {useId} from "react";

/** Ids estables para asociar etiqueta, ayuda y error con un control (usado por FormField y los inputs existentes). */
export const useFieldIds = (explicitId?: string) => {
    const generated = useId();
    const id = explicitId ?? generated;
    return {id, hintId: `${id}-hint`, errorId: `${id}-error`};
};

/** Atributos aria de un control con ayuda y/o error. */
export const fieldAria = (ids: {hintId: string; errorId: string}, {hint, error}: {hint?: boolean; error?: boolean}) => ({
    "aria-invalid": error || undefined,
    "aria-describedby": [error && ids.errorId, hint && ids.hintId].filter(Boolean).join(" ") || undefined,
});
