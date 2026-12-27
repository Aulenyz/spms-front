import {useMemo} from "react";
import {useQuery} from "@tanstack/react-query";

import {CourseGradesService} from "../../../services/course/CourseGradesService.ts";
import {AreaOutcomeLabel, FinalAreaResult, FinalGrades} from "../../../domain/model/course/CompetencyGrades.ts";
import {DetailSection} from "../../../components/ui/detail/DetailSection.tsx";
import {EmptyState} from "../../../components/ui/feedback/EmptyState.tsx";
import {apiErrorMessage} from "../../../utils/apiError.ts";
import {ErrorNotice, FormSkeleton} from "../../academic/ConfigField.tsx";
import {downloadCsv, formatScore, gradeKeys, studentFullName} from "./gradeUtils.ts";
import {ROW_HEIGHT, TABLE, TD, TD_STICKY, TH, TH_ROW, TH_STICKY, VIEWPORT_HEIGHT} from "./gradeStyles.ts";
import {useVirtualRows} from "./useVirtualRows.ts";

const service = CourseGradesService.instance;

const outcomeNote = (result: FinalAreaResult) =>
    result.attendanceFailed ? "Por asistencia" : result.outcome ? AreaOutcomeLabel[result.outcome] : undefined;

/** De dónde sale la nota que se muestra. */
const gradeDetail = (result: FinalAreaResult) => [
    result.finalScore != null && result.finalScore !== result.score && `Nota de los períodos: ${formatScore(result.finalScore)}`,
    result.completivaScore != null && `Completiva: ${formatScore(result.completivaScore)}`,
    result.extraordinaryScore != null && `Extraordinaria: ${formatScore(result.extraordinaryScore)}`,
    result.attendancePct != null && `Asistencia: ${formatScore(result.attendancePct)} %`,
].filter(Boolean).join(" · ");

const AreaCell = ({result}: { result?: FinalAreaResult }) => {
    if (!result || (result.score == null && !result.partial)) return <span className="text-fg-muted">-</span>;
    const failed = result.status === "FAILED";
    const passed = result.status === "PASSED";
    const note = outcomeNote(result);
    const detail = gradeDetail(result);
    return (
        <span className="inline-flex items-center gap-2 tabular-nums"
              title={[detail, ...(result.partial ? result.reasons : [])].filter(Boolean).join(". ") || undefined}>
            {result.score != null
                ? <span className={`font-semibold ${failed ? "text-status-danger" : ""}`}>{formatScore(result.score)}</span>
                : <span className="text-fg-muted">Sin nota</span>}
            {(passed || failed) && (
                <span className={passed ? "text-status-success" : "text-status-danger"}>
                    <i className={`fa ${passed ? "fa-check" : "fa-xmark"}`} aria-hidden="true"/>
                    <span className="sr-only">{passed ? "Aprobada" : "Reprobada"}</span>
                </span>
            )}
            {note && <span className="rounded-full bg-status-info-soft px-2 text-xs font-semibold text-fg">{note}</span>}
            {result.partial && <span className="rounded-full bg-status-partial-soft px-2 text-xs font-semibold text-status-partial">Parcial</span>}
            {detail && <span className="sr-only">{detail}</span>}
        </span>
    );
};

/** Motivos de resultados parciales por área, agrupados (suelen repetirse en todos los estudiantes). */
const partialSummary = (grades: FinalGrades) => grades.areas.map((area) => {
    const counts = new Map<string, number>();
    grades.students.forEach((student) => {
        const result = student.areas.find((item) => item.assignmentId === area.assignmentId);
        if (result?.partial) (result.reasons.length ? result.reasons : ["Resultado provisional"]).forEach((reason) => counts.set(reason, (counts.get(reason) ?? 0) + 1));
    });
    return {area, reasons: [...counts.entries()]};
}).filter((item) => item.reasons.length > 0);

const Table = ({grades}: { grades: FinalGrades }) => {
    const windowing = useVirtualRows(grades.students.length, {rowHeight: ROW_HEIGHT, viewportHeight: VIEWPORT_HEIGHT});
    const visible = grades.students.slice(windowing.start, windowing.end);
    const columns = grades.areas.length + 2;
    return (
        <div className="relative overflow-auto rounded-lg border border-line" style={{maxHeight: VIEWPORT_HEIGHT}} role="region"
             aria-label="Notas finales por materia" tabIndex={0} onScroll={windowing.onScroll}>
            <table className={TABLE} aria-rowcount={grades.students.length + 1}>
                <caption className="sr-only">Nota final y situación de cada estudiante por materia. Nota mínima: {formatScore(grades.scheme.minPassing) || "no definida"}.</caption>
                <thead>
                <tr aria-rowindex={1}>
                    <th scope="col" className={`${TH} ${TH_STICKY} min-w-[14rem]`}>Estudiante</th>
                    {grades.areas.map((area) => <th key={area.assignmentId} scope="col" className={`${TH} text-center`} title={area.competencies.join(", ")}>{area.subjectName}</th>)}
                    <th scope="col" className={`${TH} text-center`}>Materias reprobadas</th>
                </tr>
                </thead>
                <tbody>
                {windowing.padTop > 0 && <tr aria-hidden="true" style={{height: windowing.padTop}}><td colSpan={columns} className="!p-0"/></tr>}
                {visible.map((student, offset) => (
                    <tr key={student.enrollmentId} aria-rowindex={windowing.start + offset + 2} style={{height: ROW_HEIGHT}}>
                        <th scope="row" className={`${TD} ${TD_STICKY} ${TH_ROW} text-left`}>
                            <strong className="block max-w-[16rem] truncate">{studentFullName(student)}</strong>
                            {student.document && <span className="block text-xs font-normal text-fg-muted">{student.document}</span>}
                        </th>
                        {grades.areas.map((area) => (
                            <td key={area.assignmentId} className={`${TD} text-center`}>
                                <AreaCell result={student.areas.find((item) => item.assignmentId === area.assignmentId)}/>
                            </td>
                        ))}
                        <td className={`${TD} text-center tabular-nums ${student.failedAreas > 0 ? "font-semibold text-status-danger" : ""}`}>{student.failedAreas}</td>
                    </tr>
                ))}
                {windowing.padBottom > 0 && <tr aria-hidden="true" style={{height: windowing.padBottom}}><td colSpan={columns} className="!p-0"/></tr>}
                </tbody>
            </table>
        </div>
    );
};

/** Nota final y situación (aprobada o reprobada) por área y estudiante, calculadas por el servidor en cada lectura. */
export const CourseFinalGradesTab = ({courseId}: { courseId: string }) => {
    const query = useQuery({
        queryKey: gradeKeys.finals(courseId),
        queryFn: ({signal}) => service.withSignal(signal).finalGrades(courseId),
        retry: false,
        meta: {silent: true},
    });
    const grades = query.data;
    const summary = useMemo(() => grades ? partialSummary(grades) : [], [grades]);

    const exportCsv = () => {
        if (!grades) return;
        const rows = grades.students.map((student) => [student.document, studentFullName(student), ...grades.areas.map((area) => {
            const result = student.areas.find((item) => item.assignmentId === area.assignmentId);
            if (!result || result.score == null) return result?.partial ? "Sin nota (parcial)" : "";
            const status = result.status === "FAILED" ? "Reprobada" : result.status === "PASSED" ? "Aprobada" : "";
            const note = outcomeNote(result);
            return `${formatScore(result.score)} ${status}${note ? ` (${note.toLowerCase()})` : ""}${result.partial ? " (parcial)" : ""}`.trim();
        }), student.failedAreas]);
        downloadCsv([["Matrícula", "Estudiante", ...grades.areas.map((area) => area.subjectName), "Materias reprobadas"], ...rows],
            `notas-finales-${grades.course.name}${grades.course.division ? `-${grades.course.division}` : ""}.csv`);
    };

    return (
        <DetailSection
            title="Notas finales"
            description="Se calculan con las notas registradas hasta hoy."
            actions={<>
                {grades && <button type="button" className="btn btn-sm" onClick={exportCsv}><i className="fa fa-file-csv me-2" aria-hidden="true"/>Exportar CSV</button>}
                <button type="button" className="btn btn-sm" onClick={() => void query.refetch()} disabled={query.isFetching}>
                    <i className={`fa fa-rotate me-2 ${query.isFetching ? "fa-spin" : ""}`} aria-hidden="true"/>Actualizar
                </button>
            </>}
        >
            {query.isPending ? <FormSkeleton rows={5}/>
                : query.isError ? <ErrorNotice onRetry={() => void query.refetch()}>{apiErrorMessage(query.error, "No se pudieron calcular las notas finales.")}</ErrorNotice>
                : !grades || grades.students.length === 0 || grades.areas.length === 0
                    ? <EmptyState icon="fa-graduation-cap" title="Sin notas finales para mostrar" description="El curso necesita estudiantes activos y materias para calcular las notas finales."/>
                    : (
                        <div className="space-y-4">
                            <p className="text-sm text-fg-secondary">
                                Nota mínima para aprobar: <strong className="text-fg">{formatScore(grades.scheme.minPassing) || "sin definir"}</strong>
                                {" "}· Períodos: {grades.periods.map((period) => period.code).join(", ") || "ninguno"}
                            </p>
                            {summary.length > 0 && (
                                <div role="status" className="rounded-xl border border-line bg-status-partial-soft px-4 py-3 text-sm text-fg">
                                    <p className="font-semibold"><i className="fa fa-circle-info me-2" aria-hidden="true"/>Hay resultados parciales (nota y situación provisionales)</p>
                                    <ul className="mt-2 space-y-1">
                                        {summary.map(({area, reasons}) => (
                                            <li key={area.assignmentId}>
                                                <strong>{area.subjectName}:</strong>{" "}
                                                {reasons.map(([reason, count]) => `${reason} (${count} ${count === 1 ? "estudiante" : "estudiantes"})`).join("; ")}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                            <Table grades={grades}/>
                        </div>
                    )}
        </DetailSection>
    );
};
