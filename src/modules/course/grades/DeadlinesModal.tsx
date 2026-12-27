import {useId, useState} from "react";

import {CenterModal} from "../../../components/shared/CenterModal.tsx";
import {GradePeriodRef} from "../../../domain/model/course/CompetencyGrades.ts";
import {CourseGradesService} from "../../../services/course/CourseGradesService.ts";
import {apiErrorMessage} from "../../../utils/apiError.ts";
import {formatDayAndMonth} from "../../../utils/dateUtils.ts";
import {ErrorNotice} from "../../academic/ConfigField.tsx";

const service = CourseGradesService.instance;

type Props = {
    courseId: string;
    period: GradePeriodRef;
    isOpen: boolean;
    onSaved: () => void;
    onClose: () => void;
};

/** Fecha límite de recuperación (RP) y fecha del reporte de un período; vacío borra la fecha. */
export const DeadlinesModal = ({courseId, period, isOpen, onSaved, onClose}: Props) => {
    const id = useId();
    const [recovery, setRecovery] = useState(period.recoveryDeadline ?? "");
    const [report, setReport] = useState(period.reportDate ?? "");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const recoveryProblem = recovery && recovery < period.startsAt ? "No puede ser anterior al inicio del período." : null;

    const submit = async () => {
        if (recoveryProblem) return;
        setBusy(true);
        setError(null);
        try {
            await service.updateDeadlines(courseId, period.id, {recoveryDeadline: recovery || null, reportDate: report || null});
            onSaved();
            onClose();
        } catch (failure) {
            setError(apiErrorMessage(failure, "No se pudieron guardar las fechas."));
        } finally {
            setBusy(false);
        }
    };

    return (
        <CenterModal title="Fechas límite" description={`${period.name}: del ${formatDayAndMonth(period.startsAt)} al ${formatDayAndMonth(period.endsAt)}`}
                     isOpen={isOpen} className="max-w-md" onClose={() => !busy && onClose()}>
            <form noValidate className="space-y-4" onSubmit={(event) => {
                event.preventDefault();
                void submit();
            }}>
                {error && <ErrorNotice>{error}</ErrorNotice>}
                <div>
                    <label htmlFor={`${id}-recovery`} className="mb-1 block text-xs font-semibold text-fg-secondary">Fecha límite de recuperación</label>
                    <input id={`${id}-recovery`} type="date" className="input input-sm w-full" value={recovery}
                           aria-invalid={recoveryProblem ? true : undefined} onChange={(event) => setRecovery(event.target.value)}/>
                    <p className={`mt-1 text-xs ${recoveryProblem ? "text-status-danger" : "text-fg-muted"}`} role={recoveryProblem ? "alert" : undefined}>
                        {recoveryProblem ?? "Después de este día los docentes ya no pueden registrar ni cambiar notas de recuperación. Vacío: sin límite."}
                    </p>
                </div>
                <div>
                    <label htmlFor={`${id}-report`} className="mb-1 block text-xs font-semibold text-fg-secondary">Fecha del reporte</label>
                    <input id={`${id}-report`} type="date" className="input input-sm w-full" value={report}
                           onChange={(event) => setReport(event.target.value)}/>
                </div>
                <div className="flex justify-end gap-2">
                    <button type="button" className="btn btn-sm" disabled={busy} onClick={onClose}>Cancelar</button>
                    <button type="submit" className="btn btn-sm btn-primary" disabled={busy || Boolean(recoveryProblem)}>{busy ? "Guardando..." : "Guardar fechas"}</button>
                </div>
            </form>
        </CenterModal>
    );
};
