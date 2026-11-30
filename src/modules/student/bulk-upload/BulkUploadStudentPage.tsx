// src/modules/student/bulk-upload/BulkUploadStudentPage.tsx

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDropzone, FileRejection } from 'react-dropzone';
import { toast } from 'react-toastify';
import { PageHeader } from '../../../components/ui/layout/PageHeader';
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
    const parts = [`Se registraron ${plural(created, 'estudiante', 'estudiantes')}.`];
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
                    toast.success('El archivo fue validado correctamente.');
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
                description="Suba su archivo o descargue la plantilla para rellenarla y subirla."
            />
            <BulkLoadBreadcrumb
                onDownload={handleDownloadTemplate}
                downloading={downloading}
            />

            <BulkOptionalColumnsGuide />

            {/* DROPZONE CARD */}
            <div className="border border-slate-200 rounded-xl p-4 bg-white">
                <div className="flex items-center gap-2 mb-4">
                    <i className="fa fa-upload text-slate-500" />
                    <span className="text-sm font-medium text-slate-700">
                        Cargar archivo de excel (.xlsx)
                    </span>
                </div>

                {/* IDLE */}
                {status === 'idle' && (
                    <div
                        {...getRootProps()}
                        className={`
                            rounded-lg border-2 border-dashed cursor-pointer
                            flex flex-col items-center justify-center gap-2 py-14 px-6 text-center
                            transition-colors duration-200
                            ${isDragActive
                                ? 'border-blue-400 bg-blue-50'
                                : 'border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50'}
                        `}
                    >
                        <input {...getInputProps()} aria-label="Archivo de estudiantes (.xlsx)" />
                        <i className="fa fa-folder-open text-2xl text-blue-400" />
                        <p className="text-sm text-slate-600">
                            Arrastra un archivo .xlsx o haz{' '}
                            <span className="text-blue-500 underline cursor-pointer">click para cargar</span>
                        </p>
                        <p className="text-xs text-slate-400">
                            Sólo se permite subir un archivo .xlsx de máximo 10MB.
                        </p>
                    </div>
                )}

                {/* SUCCESS */}
                {status === 'success' && fileInfo && (
                    <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-100 bg-white p-4 shadow transition-all duration-200">
                        <div className="flex items-center gap-4">
                            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-green-50">
                                <i className="fa fa-file-excel text-2xl text-green-600" />
                            </div>
                            <div className="flex flex-col gap-0.5">
                                <p className="text-sm font-semibold text-slate-700 tracking-tight">{fileInfo.name}</p>
                                <p className="text-xs font-medium text-slate-400">{fileInfo.sizeKb} KB</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            {validating ? (
                                <span className="flex items-center gap-2 text-sm font-medium text-slate-500" role="status">
                                    <i className="fa fa-spinner fa-spin text-blue-400" aria-hidden="true" />
                                    Validando archivo...
                                </span>
                            ) : loading ? (
                                <span className="flex items-center gap-2 text-sm font-medium text-slate-500">
                                    <i className="fa fa-spinner fa-spin text-blue-400" aria-hidden="true" />
                                    Registrando estudiantes...
                                </span>
                            ) : (
                                <span className="flex items-center gap-2 text-sm font-medium text-green-600">
                                    <i className="fa fa-check-circle text-lg text-green-500" />
                                    Archivo cargado correctamente
                                </span>
                            )}
                            <button
                                onClick={handleReset}
                                disabled={validating || loading}
                                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-400 hover:bg-slate-50 hover:text-slate-600 active:scale-95 disabled:opacity-40 transition-all duration-150"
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
                        className="rounded-lg border-2 border-dashed border-red-400 bg-red-50 cursor-pointer
                                   flex flex-col items-center justify-center gap-2 py-14 px-6 text-center
                                   transition-colors duration-200 hover:bg-red-100"
                    >
                        <input {...getInputProps()} aria-label="Archivo de estudiantes (.xlsx)" />
                        <i className="fa fa-exclamation-circle text-2xl text-red-500" />
                        <p className="text-sm font-medium text-red-600" role="alert">{errorMessage}</p>
                        <button
                            onClick={(e) => { e.stopPropagation(); handleReset(); }}
                            className="mt-1 text-xs text-red-400 underline hover:text-red-600"
                            type="button"
                        >
                            Limpiar e intentar de nuevo
                        </button>
                    </div>
                )}
            </div>

            {/* PROGRESO DE LA CARGA */}
            {loading && (
                <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-4" role="status" aria-live="polite">
                    <div className="flex items-center gap-2 text-sm font-medium text-blue-700">
                        <i className="fa fa-spinner fa-spin" aria-hidden="true" />
                        Registrando {plural(validationResult?.totalRows ?? 0, 'fila', 'filas')}. No cierres esta página.
                    </div>
                    <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-blue-100">
                        <div className="h-full w-full animate-pulse rounded-full bg-blue-400" />
                    </div>
                </div>
            )}

            {/* ERROR DE LA CARGA */}
            {loadError && !loading && (
                <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
                    <i className="fa fa-exclamation-circle mt-0.5 text-red-500" aria-hidden="true" />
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
                <ValidationConsole result={validationResult} validatedAt={validatedAt}
                                   title={rejectedOnLoad ? 'Filas rechazadas' : undefined} />
            )}

            {/* FOOTER */}
            {validationResult && (
                <div className="flex flex-wrap items-center justify-end gap-3">
                    {!hasBlockingErrors && !hasRows && (
                        <span className="text-sm text-slate-500">El archivo no tiene filas para cargar.</span>
                    )}
                    <button
                        disabled={!canLoad}
                        aria-busy={loading}
                        className="btn btn-sm btn-primary disabled:opacity-40 disabled:cursor-not-allowed"
                        type="button"
                        onClick={() => void handleLoad()}
                    >
                        <i className={loading ? 'fa fa-spinner fa-spin me-1' : 'fa fa-arrow-right me-1'} aria-hidden="true" />
                        {loading ? 'Cargando...' : 'Continuar'}
                    </button>
                </div>
            )}
        </div>
    );
};
