import {useEffect, useState} from "react";
import {useMutation, useQueryClient} from "@tanstack/react-query";
import {toast} from "react-toastify";

import {CenterModal} from "../../components/shared/CenterModal.tsx";
import {AbsenceExcuse, formatLocalDate} from "../../domain/attendance/Attendance.ts";
import {AbsenceExcuseService} from "../../services/attendance/AttendanceService.ts";
import {queryKeys} from "../../app/query/queryKeys.ts";
import {apiErrorMessage} from "../../utils/apiError.ts";
import {errorStatus} from "./excuseErrors.ts";

const service = AbsenceExcuseService.instance;
const NOTE_MAX = 255;

export type ExcuseDecision = "approve" | "reject";

/** Confirmación para aprobar o rechazar una excusa pendiente; el motivo del rechazo es obligatorio. */
export const ExcuseResolutionModal = ({excuse, decision, onClose}: {
    excuse: AbsenceExcuse | null;
    decision: ExcuseDecision;
    onClose: () => void;
}) => {
    const queryClient = useQueryClient();
    const [note, setNote] = useState("");
    const [error, setError] = useState<string | null>(null);
    const rejecting = decision === "reject";

    useEffect(() => {
        setNote("");
        setError(null);
    }, [excuse, decision]);

    const resolve = useMutation({
        mutationFn: () => rejecting ? service.reject(excuse!.id, note.trim()) : service.approve(excuse!.id, note.trim()),
        onSuccess: () => {
            toast.success(rejecting ? "Excusa rechazada con éxito." : "Excusa aprobada con éxito.");
            void queryClient.invalidateQueries({queryKey: queryKeys.excuses.all});
            void queryClient.invalidateQueries({queryKey: queryKeys.attendance.all});
            void queryClient.invalidateQueries({queryKey: queryKeys.alerts.all});
            onClose();
        },
        onError: (failure) => {
            setError(apiErrorMessage(failure, "No se pudo resolver la excusa."));
            // 409: otra persona ya la resolvió; se recarga la lista para mostrar su estado real.
            if (errorStatus(failure) === 409) void queryClient.invalidateQueries({queryKey: queryKeys.excuses.all});
        },
    });

    const missingNote = rejecting && !note.trim();

    return (
        <CenterModal isOpen={Boolean(excuse)} onClose={() => !resolve.isPending && onClose()} className="max-w-lg"
                     title={rejecting ? "Rechazar excusa" : "Aprobar excusa"}
                     description={excuse ? `${excuse.studentName} · ${formatLocalDate(excuse.startDate)} al ${formatLocalDate(excuse.endDate)}` : undefined}>
            <form noValidate className="space-y-4" onSubmit={(event) => {
                event.preventDefault();
                if (missingNote) return setError("Indica el motivo del rechazo.");
                setError(null);
                resolve.mutate();
            }}>
                <p className="text-sm" style={{color: "var(--text-secondary)"}}>
                    {rejecting
                        ? "El estudiante conservará sus ausencias y tardanzas de esas fechas. Esta decisión no se puede deshacer."
                        : "Las ausencias y tardanzas de esas fechas dejarán de contar en la asistencia. Esta decisión no se puede deshacer."}
                </p>
                {error && (
                    <div role="alert" className="rounded-xl px-3 py-2 text-sm" style={{background: "var(--danger-soft)", color: "var(--danger)"}}>
                        <i className="fa fa-triangle-exclamation me-2"/>{error}
                    </div>
                )}
                <div>
                    <label htmlFor="excuse-note" className="form-label">
                        {rejecting ? <>Motivo del rechazo<span aria-hidden="true">*</span></> : "Nota (opcional)"}
                    </label>
                    <textarea id="excuse-note" rows={3} maxLength={NOTE_MAX} value={note} className="input h-auto min-h-[5rem] w-full resize-none py-3"
                              aria-required={rejecting || undefined} aria-invalid={Boolean(error) && missingNote} onChange={(event) => setNote(event.target.value)}/>
                    <p className="mt-1 text-right text-xs" style={{color: "var(--text-tertiary)"}}>{note.length}/{NOTE_MAX}</p>
                </div>
                <div className="flex justify-end gap-2">
                    <button type="button" className="btn btn-sm" disabled={resolve.isPending} onClick={onClose}>Cancelar</button>
                    <button type="submit" className={rejecting ? "btn btn-sm btn-danger" : "btn btn-sm btn-success"} disabled={resolve.isPending}>
                        {resolve.isPending ? <><i className="fa fa-spinner fa-spin"/>Guardando...</>
                            : rejecting ? "Rechazar excusa" : "Aprobar excusa"}
                    </button>
                </div>
            </form>
        </CenterModal>
    );
};
