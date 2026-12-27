import {useEffect, useMemo, useState} from "react";
import {useQuery, useQueryClient} from "@tanstack/react-query";
import {toast} from "react-toastify";

import {CourseAcademicAssignment} from "../../../domain/model/course/Course.ts";
import {EvaluationPeriod} from "../../../domain/model/course/EvaluationPeriod.ts";
import {CompetencySheet, QualitativeLevelLabel, SheetStatus, SheetStatusLabel} from "../../../domain/model/course/CompetencyGrades.ts";
import {CourseService} from "../../../services/course/CourseService.ts";
import {CourseGradesService} from "../../../services/course/CourseGradesService.ts";
import {DetailSection} from "../../../components/ui/detail/DetailSection.tsx";
import {EmptyState} from "../../../components/ui/feedback/EmptyState.tsx";
import {apiErrorCode, apiErrorMessage} from "../../../utils/apiError.ts";
import {ErrorNotice, FormSkeleton} from "../../academic/ConfigField.tsx";
import {GradeMatrix} from "./GradeMatrix.tsx";
import {ReasonModal} from "./ReasonModal.tsx";
import {DeadlinesModal} from "./DeadlinesModal.tsx";
import {downloadCsv, formatScore, gradeKeys, studentFullName, effectiveScore} from "./gradeUtils.ts";

const courses = CourseService.instance;
const gradesService = CourseGradesService.instance;

type Props = {
    courseId: string;
    assignments: CourseAcademicAssignment[];
    /** Bloquear y reabrir períodos o notas publicadas (GRADES_REOPEN). */
    canReopen: boolean;
    /** Cambiar las fechas límite (ACADEMIC_CONFIGURATION_EDIT). */
    canEditDeadlines: boolean;
};

const STATUS_CLASS: Record<SheetStatus, string> = {
    OPEN: "detail-badge detail-badge-success",
    LOCKED: "detail-badge detail-badge-muted",
    PUBLISHED: "detail-badge",
};

const formatDate = (value?: string | null): string => {
    if (!value) return "Sin definir";
    // Una fecha sola se lee como día local; un instante (con hora y zona) se convierte a la hora local.
    const date = new Date(value.length === 10 ? `${value}T00:00:00` : value);
    return date.toLocaleDateString("es", {day: "numeric", month: "short", year: "numeric"});
};

const defaultPeriod = (periods: EvaluationPeriod[]): EvaluationPeriod | undefined =>
    periods.find((period) => period.state === "OPEN") ?? [...periods].reverse().find((period) => period.state === "ENDED") ?? periods[0];

/** Mensaje de un error de la API de notas; los 409 conocidos se explican. */
const gradeErrorMessage = (error: unknown, fallback: string): string => {
    switch (apiErrorCode(error)) {
        case "PERIOD_LOCKED": return "El período está bloqueado.";
        case "GRADES_PUBLISHED": return "Las notas de la materia ya están publicadas.";
        case "VERSION_CONFLICT": return "Las notas cambiaron mientras las veías. Actualiza la planilla.";
        default: return apiErrorMessage(error, fallback);
    }
};

export const CourseGradesTab = ({courseId, assignments, canReopen, canEditDeadlines}: Props) => {
    const queryClient = useQueryClient();
    const [assignmentId, setAssignmentId] = useState<number | null>(assignments[0]?.id ?? null);
    const [periodId, setPeriodId] = useState<number | null>(null);
    const [dialog, setDialog] = useState<"lock" | "reopen-period" | "reopen-grades" | "deadlines" | null>(null);

    const periodsQuery = useQuery({
        queryKey: ["courses", "evaluation-periods", courseId],
        queryFn: ({signal}) => courses.withSignal(signal).evaluationPeriods(courseId),
        meta: {silent: true},
    });
    const periods = useMemo(() => periodsQuery.data ?? [], [periodsQuery.data]);
    useEffect(() => {
        if (periodId == null && periods.length) setPeriodId(defaultPeriod(periods)?.id ?? null);
    }, [periodId, periods]);

    const sheetQuery = useQuery({
        queryKey: gradeKeys.sheet(courseId, periodId, assignmentId),
        queryFn: ({signal}) => gradesService.withSignal(signal).sheet(courseId, periodId as number, assignmentId as number),
        enabled: periodId != null && assignmentId != null,
        retry: false,
        meta: {silent: true},
    });
    const sheet: CompetencySheet | undefined = sheetQuery.data;
    const refresh = () => queryClient.invalidateQueries({queryKey: gradeKeys.all(courseId)});
    const locked = Boolean(sheet?.period.lockedAt);

    const run = (action: (reason: string) => Promise<unknown>, success: string) => async (reason: string) => {
        try {
            await action(reason);
        } catch (error) {
            throw new Error(gradeErrorMessage(error, "No se pudo completar la acción."));
        }
        toast.success(success);
        await refresh();
    };

    const exportCsv = () => {
        if (!sheet) return;
        const header = ["Matrícula", "Estudiante", ...sheet.competencies.map((competency) => competency.isDefault ? "General" : competency.code)];
        const rows = sheet.students.map((student) => {
            const cells = new Map(student.grades.map((cell) => [cell.competencyId, cell]));
            return [student.document, studentFullName(student), ...sheet.competencies.map((competency) => {
                const cell = cells.get(competency.id);
                if (!cell) return "";
                if (cell.notEvaluated) return "NE";
                if (cell.level) return cell.level;
                const score = formatScore(effectiveScore(cell, sheet.scheme));
                return cell.recoveryScore != null ? `${formatScore(cell.score)} (RP ${formatScore(cell.recoveryScore)})` : score;
            })];
        });
        downloadCsv([header, ...rows], `notas-${sheet.course.name}-${sheet.subject.name}-${sheet.period.code}.csv`);
    };

    if (!assignments.length) {
        return <EmptyState icon="fa-book-open" title="El curso no tiene materias" description="Asigna materias al curso para ver sus calificaciones."/>;
    }

    return (
        <DetailSection
            title="Calificaciones por competencia"
            description="Planilla de solo lectura: las notas las registran los docentes."
            actions={<>
                {sheet && <button type="button" className="btn btn-sm" onClick={exportCsv}><i className="fa fa-file-csv me-2" aria-hidden="true"/>Exportar CSV</button>}
                <button type="button" className="btn btn-sm" onClick={() => void sheetQuery.refetch()} disabled={sheetQuery.isFetching}>
                    <i className={`fa fa-rotate me-2 ${sheetQuery.isFetching ? "fa-spin" : ""}`} aria-hidden="true"/>Actualizar
                </button>
            </>}
        >
            <div className="space-y-4">
                <div className="flex flex-wrap items-end gap-3">
                    <label className="text-xs font-semibold text-fg-secondary">
                        <span className="mb-1 block">Materia</span>
                        <select className="select select-sm min-w-[14rem]" value={assignmentId ?? ""} onChange={(event) => setAssignmentId(Number(event.target.value))}>
                            {assignments.map((assignment) => <option key={assignment.id} value={assignment.id}>{assignment.subject.name}</option>)}
                        </select>
                    </label>
                    <label className="text-xs font-semibold text-fg-secondary">
                        <span className="mb-1 block">Período</span>
                        <select className="select select-sm min-w-[12rem]" value={periodId ?? ""} disabled={!periods.length}
                                onChange={(event) => setPeriodId(Number(event.target.value))}>
                            {periods.map((period) => <option key={period.id} value={period.id}>{period.code} · {period.name}</option>)}
                        </select>
                    </label>
                </div>

                {periodsQuery.isPending ? <FormSkeleton rows={2}/>
                    : periodsQuery.isError ? <ErrorNotice onRetry={() => void periodsQuery.refetch()}>{apiErrorMessage(periodsQuery.error, "No se pudieron cargar los períodos.")}</ErrorNotice>
                    : !periods.length ? <EmptyState icon="fa-calendar" title="El curso no tiene períodos de evaluación" description="Define los períodos en la pestaña Evaluaciones para ver las notas."/>
                    : sheetQuery.isPending ? <FormSkeleton rows={5}/>
                    : sheetQuery.isError ? <ErrorNotice onRetry={() => void sheetQuery.refetch()}>{apiErrorMessage(sheetQuery.error, "No se pudo cargar la planilla.")}</ErrorNotice>
                    : sheet && (
                        <>
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                                <span className={STATUS_CLASS[sheet.status]}><span className="detail-badge-dot"/>{SheetStatusLabel[sheet.status]}</span>
                                {locked && sheet.status !== "LOCKED" && <span className="detail-badge detail-badge-muted"><span className="detail-badge-dot"/>Período bloqueado</span>}
                                {sheet.status === "PUBLISHED" && sheet.publishedAt && (
                                    <span className="text-fg-secondary">Publicada el {formatDate(sheet.publishedAt)}{sheet.publishedBy ? ` por ${sheet.publishedBy}` : ""}</span>
                                )}
                                <span className="text-fg-secondary">
                                    {sheet.scheme.formulaType === "QUALITATIVE" ? "Evaluación cualitativa, sin nota numérica" : <>
                                        Escala {formatScore(sheet.scheme.scaleMin)}-{formatScore(sheet.scheme.scaleMax)} · Mínimo para aprobar: <strong className="text-fg">{formatScore(sheet.scheme.minPassing) || "sin definir"}</strong>
                                    </>}
                                </span>
                            </div>
                            <dl className="grid gap-3 text-sm sm:grid-cols-3">
                                <div><dt className="text-xs text-fg-muted">Límite de recuperación (RP)</dt><dd className="text-fg">{formatDate(sheet.period.recoveryDeadline)}</dd></div>
                                <div><dt className="text-xs text-fg-muted">Fecha del reporte</dt><dd className="text-fg">{formatDate(sheet.period.reportDate)}</dd></div>
                                <div><dt className="text-xs text-fg-muted">Período</dt><dd className="text-fg">{formatDate(sheet.period.startsAt)} - {formatDate(sheet.period.endsAt)}</dd></div>
                            </dl>

                            {(canReopen || canEditDeadlines) && (
                                <div className="flex flex-wrap gap-2">
                                    {canReopen && !locked && <button type="button" className="btn btn-sm" onClick={() => setDialog("lock")}><i className="fa fa-lock me-2" aria-hidden="true"/>Bloquear período</button>}
                                    {canReopen && locked && <button type="button" className="btn btn-sm" onClick={() => setDialog("reopen-period")}><i className="fa fa-lock-open me-2" aria-hidden="true"/>Reabrir período</button>}
                                    {canReopen && sheet.status === "PUBLISHED" && (
                                        <button type="button" className="btn btn-sm" disabled={locked} title={locked ? "Reabre primero el período" : undefined} onClick={() => setDialog("reopen-grades")}>
                                            <i className="fa fa-rotate-left me-2" aria-hidden="true"/>Reabrir notas publicadas
                                        </button>
                                    )}
                                    {canEditDeadlines && (
                                        <button type="button" className="btn btn-sm" disabled={locked} title={locked ? "Las fechas de un período bloqueado no cambian" : undefined} onClick={() => setDialog("deadlines")}>
                                            <i className="fa fa-calendar-days me-2" aria-hidden="true"/>Fechas límite
                                        </button>
                                    )}
                                </div>
                            )}

                            {sheet.students.length === 0 ? (
                                <EmptyState icon="fa-user-graduate" title="No hay estudiantes activos" description="El curso no tiene estudiantes inscritos para este período."/>
                            ) : (
                                <>
                                    <GradeMatrix sheet={sheet}/>
                                    <p className="text-xs text-fg-muted">
                                        {sheet.scheme.formulaType === "QUALITATIVE"
                                            ? `NE: no evaluado. ${(sheet.scheme.levels ?? []).map((level) => `${level}: ${QualitativeLevelLabel[level].toLowerCase()}`).join(" · ")}.`
                                            : `NE: no evaluado. RP: nota de recuperación ${sheet.scheme.recoveryMode === "ADD" ? "(se suma a la nota hasta el máximo de la escala)" : "(reemplaza la nota)"}. Las notas que no llegan al mínimo se marcan como reprobadas.`}
                                    </p>
                                </>
                            )}

                            <ReasonModal isOpen={dialog === "lock"} title="Bloquear período"
                                         description={`Nadie podrá cambiar ni publicar notas de ${sheet.period.name} hasta que lo reabras.`}
                                         confirmLabel="Bloquear" onClose={() => setDialog(null)}
                                         onConfirm={run((reason) => gradesService.lock(courseId, sheet.period.id, reason), "Período bloqueado.")}/>
                            <ReasonModal isOpen={dialog === "reopen-period"} title="Reabrir período"
                                         description={`Los docentes podrán volver a calificar ${sheet.period.name}.`}
                                         confirmLabel="Reabrir período" onClose={() => setDialog(null)}
                                         onConfirm={run((reason) => gradesService.reopen(courseId, sheet.period.id, reason), "Período reabierto.")}/>
                            <ReasonModal isOpen={dialog === "reopen-grades"} title="Reabrir notas publicadas"
                                         description={`Se reabren las notas publicadas de ${sheet.subject.name} en ${sheet.period.name} para que el docente las corrija.`}
                                         confirmLabel="Reabrir notas" onClose={() => setDialog(null)}
                                         onConfirm={run((reason) => gradesService.reopen(courseId, sheet.period.id, reason, sheet.assignmentId), "Notas reabiertas.")}/>
                            {dialog === "deadlines" && (
                                <DeadlinesModal isOpen courseId={courseId} period={sheet.period} onSaved={() => {
                                    toast.success("Fechas guardadas.");
                                    void refresh();
                                }} onClose={() => setDialog(null)}/>
                            )}
                        </>
                    )}
            </div>
        </DetailSection>
    );
};
