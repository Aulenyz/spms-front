import {useRef} from "react";
import {useMutation, useQueryClient} from "@tanstack/react-query";

import {queryKeys} from "../../../app/query/queryKeys.ts";
import {
    BulkImportError,
    BulkImportErrorResponse,
    BulkImportResult,
    BulkValidationItem,
    BulkValidationResult,
} from "../../../domain/student/BulkValidation.ts";
import {StudentService} from "../../../services/student/StudentService.ts";

const studentService = StudentService.instance;

/** Error de la carga ya preparado para mostrarlo: mensaje y, si la API las envió, las filas rechazadas. */
export type BulkLoadFailure = {
    message: string;
    /** Filas rechazadas en el formato de la consola de validación; null si el error no es del archivo. */
    rejected: BulkValidationResult | null;
};

const toItem = (error: BulkImportError): BulkValidationItem => ({
    type: "ERROR",
    code: error.code ?? "",
    message: error.message?.trim() || "La fila tiene datos no válidos.",
    column: error.column ?? "",
    row: error.row ?? 0,
    field: error.field ?? "",
    cell: error.cell ?? "",
    foundValue: error.document ?? "",
});

/** Traduce la respuesta de error de la API a algo que la pantalla pueda mostrar. */
export const toBulkLoadFailure = (error: unknown, totalRows: number): BulkLoadFailure => {
    const payload = (typeof error === "object" && error !== null ? error : {}) as BulkImportErrorResponse;
    const status = payload.status;
    const errors = Array.isArray(payload.errors) ? payload.errors : [];
    const warnings = Array.isArray(payload.warnings) ? payload.warnings : [];
    const apiMessage = typeof payload.message === "string" && payload.message.trim() ? payload.message : null;

    if (errors.length > 0) {
        const rejectedRows = new Set(errors.map((item) => item.row).filter((row) => row !== undefined)).size;
        return {
            message: apiMessage ?? "El archivo contiene errores. Corrígelos y vuelve a cargarlo.",
            rejected: {
                totalRows,
                summary: {errors: errors.length, warnings: warnings.length, valid: Math.max(totalRows - rejectedRows, 0)},
                errors: errors.map(toItem),
                warnings,
            },
        };
    }
    if (status === 403) return {message: "No tienes permiso para registrar estudiantes.", rejected: null};
    if (status === 413) return {message: "El archivo es demasiado grande para cargarlo.", rejected: null};
    return {message: apiMessage ?? "No se pudieron registrar los estudiantes. Intenta de nuevo.", rejected: null};
};

/**
 * Carga definitiva de estudiantes desde el archivo ya validado. Ignora un segundo envío mientras el primero sigue en
 * curso (el estado de la mutación tarda un render en reflejarse, por eso además se usa una referencia).
 */
export const useStudentBulkLoad = () => {
    const queryClient = useQueryClient();
    const inFlight = useRef(false);

    const mutation = useMutation({
        mutationFn: async (file: File): Promise<BulkImportResult> => (await studentService.loadBulk(file)).result,
        onSuccess: () => {
            [queryKeys.students.all, queryKeys.guardians.all]
                .forEach((queryKey) => void queryClient.invalidateQueries({queryKey}));
        },
    });

    const load = async (file: File): Promise<BulkImportResult | null> => {
        if (inFlight.current) return null;
        inFlight.current = true;
        try {
            return await mutation.mutateAsync(file);
        } finally {
            inFlight.current = false;
        }
    };

    return {load, loading: mutation.isPending};
};
