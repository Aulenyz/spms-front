// src/domain/student/BulkValidation.ts

export type BulkValidationType = 'ERROR' | 'WARNING';

export interface BulkValidationItem {
    type: BulkValidationType;
    code: string;
    message: string;
    column: string;
    row: number;
    field: string;
    cell: string;
    foundValue: string;
}

export interface BulkValidationSummary {
    errors: number;
    warnings: number;
    valid: number;
}

export interface BulkValidationResult {
    totalRows: number;
    summary: BulkValidationSummary;
    errors: BulkValidationItem[];
    warnings: BulkValidationItem[];
}

export interface BulkValidationResponse {
    result: BulkValidationResult;
}

/** Resultado de la carga definitiva (POST /students/bulk/load). */
export interface BulkImportResult {
    totalRows: number;
    importedStudents: number;
    createdGuardians: number;
    existingGuardians: number;
}

export interface BulkImportResponse {
    result: BulkImportResult;
}

/** Fila rechazada por la carga definitiva. */
export interface BulkImportError {
    code?: string;
    document?: string;
    cell?: string;
    row?: number;
    column?: string;
    field?: string;
    message?: string;
}

/** Cuerpo del 400 de la carga definitiva cuando el archivo tiene errores. */
export interface BulkImportErrorResponse {
    status?: number;
    message?: string;
    errors?: BulkImportError[];
    warnings?: BulkValidationItem[];
}