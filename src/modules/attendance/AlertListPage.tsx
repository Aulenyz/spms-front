import {useMemo, useState} from "react";
import {keepPreviousData, useQuery} from "@tanstack/react-query";
import {Link} from "react-router-dom";

import {queryKeys} from "../../app/query/queryKeys.ts";
import {AlertService} from "../../services/attendance/AttendanceService.ts";
import {AlertFilters, AlertKind, AlertKindLabel, RiskAlert} from "../../domain/attendance/Attendance.ts";
import {Course} from "../../domain/model/course/Course.ts";
import {Page, Pagination} from "../../domain/filters/Page.ts";
import {PageHeader} from "../../components/ui/layout/PageHeader.tsx";
import {DataTableCard} from "../../components/ui/data/DataTableCard.tsx";
import {EmptyState} from "../../components/ui/feedback/EmptyState.tsx";
import {LoadingContent} from "../../components/io/output/LoadingContent.tsx";
import {Pager} from "../../components/io/input/Pager.tsx";
import {CourseSearchSelect} from "../../components/io/input/business/CourseSearchSelect.tsx";
import {PermittedLink} from "../../components/auth/PermittedLink.tsx";
import {AuthorityKey} from "../../domain/model/user/authorities.ts";
import {apiErrorMessage} from "../../utils/apiError.ts";
import {KindLabel, SeverityPill} from "./AlertBadges.tsx";
import {alertDetail} from "./alertDetail.ts";

const service = AlertService.instance;
const EMPTY_PAGE: Page<RiskAlert> = Pagination.empty<RiskAlert>();

export const AlertListPage = () => {
    const [kind, setKind] = useState<AlertKind | "">("");
    const [course, setCourse] = useState<Course | null>(null);
    const [page, setPage] = useState(0);
    const [size, setSize] = useState(10);

    const filters: AlertFilters = useMemo(() => ({kind: kind || undefined, courseId: course?.id}), [kind, course]);
    const query = useQuery({
        queryKey: queryKeys.alerts.list({filters, page, size}),
        queryFn: ({signal}) => service.withSignal(signal).search(filters, page, size),
        placeholderData: keepPreviousData,
        meta: {silent: true},
    });
    const alerts = query.data ?? EMPTY_PAGE;

    const filterBar = (
        <div className="flex flex-wrap items-end gap-3">
            <label className="block w-full text-xs font-semibold sm:w-60" style={{color: "var(--text-secondary)"}}>
                <span className="mb-1 block">Tipo</span>
                <select className="select" value={kind} onChange={(event) => {setKind(event.target.value as AlertKind | ""); setPage(0);}}>
                    <option value="">Todos los tipos</option>
                    {(Object.keys(AlertKindLabel) as AlertKind[]).map((key) => <option key={key} value={key}>{AlertKindLabel[key]}</option>)}
                </select>
            </label>
            <div className="w-full sm:w-72">
                <span className="mb-1 block text-xs font-semibold" style={{color: "var(--text-secondary)"}}>Curso</span>
                <CourseSearchSelect value={course} onChange={(next) => {setCourse(next); setPage(0);}}/>
            </div>
            {(kind || course) && (
                <button type="button" className="btn btn-sm mb-0.5" onClick={() => {setKind(""); setCourse(null); setPage(0);}}>Restablecer</button>
            )}
        </div>
    );

    return (
        <div className="space-y-6">
            <PageHeader title="Alertas académicas"
                        description="Estudiantes con asistencia baja, ausencias seguidas o notas bajas. Las más graves aparecen primero."/>
            <DataTableCard title="Alertas activas" description="Se calculan con las reglas del esquema de evaluación de cada curso."
                           filters={filterBar} filtersLayout="row"
                           footer={alerts.content.length > 0 && <Pager page={alerts} onChange={setPage}
                                                                       onPageSizeChange={(value) => {setSize(value); setPage(0);}}/>}>
                {query.isPending ? <LoadingContent loading className="py-16"/> : query.isError && !query.data ? (
                    <div className="space-y-3 p-5 text-center">
                        <EmptyState title="No se pudieron cargar las alertas" icon="fa-triangle-exclamation"
                                    description={apiErrorMessage(query.error, "Revisa tu conexión e inténtalo de nuevo.")}/>
                        <button type="button" className="btn btn-sm" disabled={query.isFetching} onClick={() => void query.refetch()}>
                            <i className={query.isFetching ? "fa fa-spinner fa-spin" : "fa fa-rotate-right"}/>Reintentar
                        </button>
                    </div>
                ) : alerts.content.length === 0 ? (
                    <EmptyState title="Sin alertas" icon="fa-circle-check"
                                description={kind || course ? "Ninguna alerta coincide con los filtros." : "Ningún estudiante está en riesgo en este momento."}/>
                ) : (
                    <div className={query.isFetching ? "overflow-x-auto opacity-70 transition-opacity" : "overflow-x-auto"}>
                        <table className="table-shell">
                            <thead>
                            <tr><th>Gravedad</th><th>Tipo</th><th>Estudiante</th><th>Curso</th><th>Detalle</th></tr>
                            </thead>
                            <tbody>
                            {alerts.content.map((alert) => (
                                <tr key={`${alert.type}-${alert.studentId}-${alert.courseId}-${alert.assignmentId ?? ""}-${alert.periodCode ?? ""}`}>
                                    <td><SeverityPill severity={alert.severity}/></td>
                                    <td className="whitespace-nowrap text-sm"><KindLabel kind={alert.type}/></td>
                                    <td>
                                        <PermittedLink authority={AuthorityKey.STUDENTS_VIEW} to={`/students/${alert.studentId}`}
                                                       className="font-semibold text-[var(--text-primary)] hover:text-[var(--accent)] hover:underline">{alert.studentName}</PermittedLink>
                                    </td>
                                    <td><Link to={`/courses/${alert.courseId}`} className="hover:text-[var(--accent)] hover:underline">{alert.courseName} {alert.courseDivision}</Link></td>
                                    <td className="max-w-md text-sm">
                                        <span className="block">{alert.message}</span>
                                        {alertDetail(alert) && <span className="block text-xs text-[var(--text-tertiary)]">{alertDetail(alert)}</span>}
                                    </td>
                                </tr>
                            ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </DataTableCard>
        </div>
    );
};
