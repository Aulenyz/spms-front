import {useState} from "react";

import {LeftModal} from "../../../components/shared/LeftModal.tsx";
import {DatePicker} from "../../../components/io/DatePicker.tsx";
import {FormFooter} from "../../../components/forms/FormFooter.tsx";
import {FormIntro} from "../../../components/forms/FormIntro.tsx";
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
        <LeftModal title="Fechas límite" isOpen={isOpen} className="h-full w-[min(420px,100vw)]" onClose={() => !busy && onClose()}>
            <form noValidate className="flex h-full min-h-0 flex-col" onSubmit={(event) => {
                event.preventDefault();
                void submit();
            }}>
                <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 pb-4 pt-4">
                    <FormIntro icon="fa-calendar-days" title={period.name}>
                        {`Del ${formatDayAndMonth(period.startsAt)} al ${formatDayAndMonth(period.endsAt)}.`}
                    </FormIntro>
                    {error && <ErrorNotice>{error}</ErrorNotice>}
                    <div>
                        <DatePicker label="Fecha límite de recuperación (opcional)" value={recovery} min={period.startsAt} clearable
                                    placeholder="Sin límite" onChange={setRecovery}/>
                        <p className={`mt-1 text-xs ${recoveryProblem ? "text-status-danger" : "text-fg-muted"}`} role={recoveryProblem ? "alert" : undefined}>
                            {recoveryProblem ?? "Después de este día los docentes ya no pueden registrar ni cambiar notas de recuperación. Vacío: sin límite."}
                        </p>
                    </div>
                    <DatePicker label="Fecha del reporte (opcional)" value={report} clearable placeholder="Sin definir" onChange={setReport}/>
                </div>
                <FormFooter onCancel={onClose} pending={busy} disabled={Boolean(recoveryProblem)}/>
            </form>
        </LeftModal>
    );
};
