// src/modules/student/bulk-upload/BulkUploadStudentPage.tsx

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDropzone, FileRejection } from 'react-dropzone';
import { toast } from 'react-toastify';
import { PageHeader } from '../../../components/ui/layout/PageHeader';
import { Button } from '../../../components/ui/Button.tsx';
import { StudentService } from '../../../services/student/StudentService';
import { BulkLoadBreadcrumb } from '../../breadcrumb/BulkLoadBreadcrumb';
import { ValidationConsole } from './ValidationConsole';
import { BulkImportResult, BulkValidationResult } from '../../../domain/student/BulkValidation.ts';
import { BulkOptionalColumnsGuide } from './BulkOptionalColumnsGuide';
import { toBulkLoadFailure, useStudentBulkLoad } from './useStudentBulkLoad.ts';

const studentService = StudentService.instance;

type DropzoneStatus = 'idle' | 'success' | 'error';

interface FileInfo {
    name: string;
    sizeKb: number;
}

const formatRejectionMessage = (rejections: FileRejection[]): string => {
    const firstError = rejections[0]?.errors[0];
    if (!firstError) return 'Archivo no válido.';
    switch (firstError.code) {
        case 'file-invalid-type': return 'Formato no permitido. Solo se aceptan archivos .xlsx.';
        case 'file-too-large':    return 'El archivo supera el límite de 10MB.';
        case 'too-many-files':    return 'Solo se permite subir un archivo a la vez.';
        default:                  return firstError.message ?? 'Error desconocido al cargar el archivo.';
    }
};

const plural = (count: number, singular: string, pluralForm: string) => `${count} ${count === 1 ? singular : pluralForm}`;

/** Resumen de la carga para el aviso final: creados, omitidos y representantes. */
const describeLoad = (result: BulkImportResult): string => {
    const created = result.importedStudents ?? 0;
    const skipped = Math.max((result.totalRows ?? 0) - created, 0);
    const parts = [`Se registraron ${plural(created, 'estudiante', 'estudiantes')} con éxito.`];
    if (skipped > 0) parts.push(`${plural(skipped, 'fila omitida', 'filas omitidas')} por no tener documento del estudiante.`);
    const newGuardians = result.createdGuardians ?? 0;
    const existingGuardians = result.existingGuardians ?? 0;
    if (newGuardians + existingGuardians > 0) {
        parts.push(`Representantes: ${plural(newGuardians, 'nuevo', 'nuevos')} y ${plural(existingGuardians, 'existente', 'existentes')}.`);
    }
    return parts.join(' ');
};

const apiMessage = (error: unknown): string | null => {
    const message = typeof error === 'object' && error !== null ? (error as { message?: unknown }).message : undefined;
    return typeof message === 'string' && message.trim() ? message : null;
};

export const BulkUploadStudentPage = () => {
    const navigate = useNavigate();
    const { load, loading } = useStudentBulkLoad();
    const [file, setFile]                         = useState<File | null>(null);
    const [downloading, setDownloading]           = useState(false);
    const [status, setStatus]                     = useState<DropzoneStatus>('idle');
    const [fileInfo, setFileInfo]                 = useState<FileInfo | null>(null);
    const [errorMessage, setErrorMessage]         = useState<string>('');
    const [validating, setValidating]             = useState(false);
    const [validationResult, setValidationResult] = useState<BulkValidationResult | null>(null);
    const [validatedAt, setValidatedAt]           = useState<Date | null>(null);
    const [loadError, setLoadError]               = useState<string | null>(null);
    const [rejectedOnLoad, setRejectedOnLoad]     = useState(false);

    const hasBlockingErrors = (validationResult?.summary.errors ?? 0) > 0;
    const hasRows = (validationResult?.totalRows ?? 0) > 0;
    const canLoad = Boolean(file) && Boolean(validationResult) && !hasBlockingErrors && hasRows && !validating && !loading;

    const handleDownloadTemplate = async () => {
        setDownloading(true);
        try {
            await studentService.downloadTemplate();
        } catch (error) {
            toast.error(apiMessage(error) ?? 'No se pudo descargar la plantilla.');
        } finally {
            setDownloading(false);
        }
    };

    const handleReset = () => {
        if (loading) return;
        setStatus('idle');
        setFile(null);
        setFileInfo(null);
        setErrorMessage('');
        setValidationResult(null);
        setValidatedAt(null);
        setLoadError(null);
        setRejectedOnLoad(false);
    };

    const handleLoad = async () => {
        if (!file || !canLoad) return;
        setLoadError(null);
        try {
            const result = await load(file);
            if (!result) return;
            toast.success(describeLoad(result), { autoClose: 10000 });
            navigate('/students/list', { replace: true });
        } catch (error) {
            const failure = toBulkLoadFailure(error, validationResult?.totalRows ?? 0);
            setLoadError(failure.message);
            if (failure.rejected) {
                setValidationResult(failure.rejected);
                setValidatedAt(new Date());
                setRejectedOnLoad(true);
            }
            toast.error(failure.message);
        }
    };

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        accept: { 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'] },
        maxSize: 10 * 1024 * 1024,
        multiple: false,
        disabled: validating || loading,
        onDrop: async (acceptedFiles, fileRejections) => {
            setLoadError(null);
            setRejectedOnLoad(false);
            if (fileRejections.length > 0) {
                setStatus('error');
                setFile(null);
                setFileInfo(null);
                setErrorMessage(formatRejectionMessage(fileRejections));
                setValidationResult(null);
                return;
            }

            if (acceptedFiles.length === 0) return;

            const selected = acceptedFiles[0];

            setFile(selected);
            setFileInfo({ name: selected.name, sizeKb: Math.round(selected.size / 1024) });
            setStatus('success');
            setValidationResult(null);
            setValidating(true);

            try {
                const response = await studentService.validateBulk(selected);
                const result = response.result;

                setValidationResult(result);
                setValidatedAt(new Date());

                // Toast según resultado de validación del backend
                if (result.summary.errors > 0) {
                    toast.error('El archivo contiene errores. Corrígelos y vuelve a cargar el archivo.');
                } else if (result.totalRows === 0) {
                    toast.warning('El archivo no tiene filas para cargar.');
                } else {
                    toast.success('El archivo se validó con éxito.');
                }
            } catch (error) {
                const message = apiMessage(error) ?? 'No se pudo conectar con el servidor para validar el archivo.';
                setStatus('error');
                setFile(null);
                setFileInfo(null);
                setErrorMessage(message);
                setValidationResult(null);
                toast.error(message);
            } finally {
                setValidating(false);
            }
        },
    });

    return (
        <div className="space-y-6">
            <PageHeader
                title="Carga masiva"
                description="Descarga la plantilla, complétala y súbela aquí."
            />
            <BulkLoadBreadcrumb
                onDownload={handleDownloadTemplate}
                downloading={downloading}
            />

            <BulkOptionalColumnsGuide />

            {/* DROPZONE CARD */}
            <section className="surface-card surface-card-content">
                <h2 className="surface-card-title mb-4">Cargar archivo de Excel (.xlsx)</h2>

                {/* IDLE */}
                {status === 'idle' && (
                    <div
                        {...getRootProps()}
                        className={`
                            rounded-lg border-2 border-dashed cursor-pointer
                            flex flex-col items-center justify-center gap-2 py-14 px-6 text-center
                            transition-colors duration-200
                            ${isDragActive
                                ? 'border-accent bg-accent-soft'
                                : 'border-line bg-surface hover:border-accent hover:bg-surface-soft'}
                        `}
                    >
                        <input {...getInputProps()} aria-label="Archivo de estudiantes (.xlsx)" />
                        <i className="fa fa-folder-open text-2xl text-accent" />
                        <p className="text-sm text-fg-secondary">
                            Arrastra un archivo .xlsx o{' '}
                            <span className="text-accent underline cursor-pointer">haz clic para elegirlo</span>
                        </p>
                        <p className="text-xs text-fg-muted">
                            Solo se permite subir un archivo .xlsx de máximo 10 MB.
                        </p>
                    </div>
                )}

                {/* SUCCESS */}
                {status === 'success' && fileInfo && (
                    <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-surface p-4">
                        <div className="flex min-w-0 items-center gap-4">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-status-success-soft">
                                <i className="fa fa-file-excel text-2xl text-status-success" aria-hidden="true" />
                            </div>
                            <div className="flex min-w-0 flex-col gap-0.5">
                                <p className="break-all text-sm font-semibold text-fg tracking-tight">{fileInfo.name}</p>
                                <p className="text-xs font-medium text-fg-muted">{fileInfo.sizeKb} KB</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            {validating ? (
                                <span className="flex items-center gap-2 text-sm font-medium text-fg-secondary" role="status">
                                    <i className="fa fa-spinner fa-spin text-accent" aria-hidden="true" />
                                    Validando archivo...
                                </span>
                            ) : loading ? (
                                <span className="flex items-center gap-2 text-sm font-medium text-fg-secondary">
                                    <i className="fa fa-spinner fa-spin text-accent" aria-hidden="true" />
                                    Registrando estudiantes...
                                </span>
                            ) : (
                                <span className="flex items-center gap-2 text-sm font-medium text-status-success">
                                    <i className="fa fa-check-circle text-lg" aria-hidden="true" />
                                    Archivo cargado con éxito
                                </span>
                            )}
                            <button
                                onClick={handleReset}
                                disabled={validating || loading}
                                className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface text-fg-muted hover:bg-surface-soft hover:text-fg-secondary active:scale-95 disabled:opacity-40 transition-all duration-150"
                                title="Eliminar archivo"
                                aria-label="Eliminar archivo"
                                type="button"
                            >
                                <i className="fa fa-times text-sm" />
                            </button>
                        </div>
                    </div>
                )}

                {/* ERROR */}
                {status === 'error' && (
                    <div
                        {...getRootProps()}
                        className="rounded-lg border-2 border-dashed border-status-danger bg-status-danger-soft cursor-pointer
                                   flex flex-col items-center justify-center gap-2 py-14 px-6 text-center"
                    >
                        <input {...getInputProps()} aria-label="Archivo de estudiantes (.xlsx)" />
                        <i className="fa fa-exclamation-circle text-2xl text-status-danger" aria-hidden="true" />
                        <p className="text-sm font-medium text-status-danger" role="alert">{errorMessage}</p>
                        <button
                            onClick={(e) => { e.stopPropagation(); handleReset(); }}
                            className="mt-1 text-xs text-status-danger underline"
                            type="button"
                        >
                            Limpiar e intentar de nuevo
                        </button>
                    </div>
                )}
            </section>

            {/* PROGRESO DE LA CARGA */}
            {loading && (
                <div className="rounded-xl border border-accent-soft bg-accent-soft p-4" role="status" aria-live="polite">
                    <div className="flex items-center gap-2 text-sm font-medium text-accent-deep">
                        <i className="fa fa-spinner fa-spin" aria-hidden="true" />
                        Registrando {plural(validationResult?.totalRows ?? 0, 'fila', 'filas')}. No cierres esta página.
                    </div>
                    <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-accent-soft">
                        <div className="h-full w-full animate-pulse rounded-full bg-accent" />
                    </div>
                </div>
            )}

            {/* ERROR DE LA CARGA */}
            {loadError && !loading && (
                <div className="flex items-start gap-3 rounded-xl border border-status-danger bg-status-danger-soft p-4 text-sm text-status-danger" role="alert">
                    <i className="fa fa-exclamation-circle mt-0.5" aria-hidden="true" />
                    <div>
                        <p className="font-semibold">No se registró ningún estudiante.</p>
                        <p>
                            {loadError}
                            {rejectedOnLoad && ' Revisa las filas rechazadas, corrige el archivo y vuelve a cargarlo.'}
                        </p>
                    </div>
                </div>
            )}

            {/* CONSOLA DE VALIDACIÓN */}
            {validationResult && validatedAt && (
                <ValidationConsole
                    result={validationResult}
                    validatedAt={validatedAt}
                    title={rejectedOnLoad ? 'Filas rechazadas' : undefined}
                    footer={
                        <div className="flex flex-wrap items-center justify-end gap-3">
                            {!hasBlockingErrors && !hasRows && (
                                <span className="text-sm text-fg-secondary">El archivo no tiene filas para cargar.</span>
                            )}
                            <Button size="sm" leadingIcon="fa-arrow-right" loading={loading} disabled={!canLoad}
                                    onClick={() => void handleLoad()}>
                                {loading ? 'Registrando…' : 'Registrar estudiantes'}
                            </Button>
                        </div>
                    }
                />
            )}
        </div>
    );
};
