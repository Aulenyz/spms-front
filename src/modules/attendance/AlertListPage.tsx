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
import {TableState} from "../../components/ui/data/TableState.tsx";
import {FilterBar, FilterDropdown} from "../../components/ui/data/FilterBar.tsx";
import {Pager} from "../../components/io/input/Pager.tsx";
import {PermittedLink} from "../../components/auth/PermittedLink.tsx";
import {AuthorityKey} from "../../domain/model/user/authorities.ts";
import {KindLabel, SeverityPill} from "./AlertBadges.tsx";
import {alertDetail} from "./alertDetail.ts";
import {CourseSearchSelect} from "../../components/io/input/business/CourseSearchSelect.tsx";

const service = AlertService.instance;
const EMPTY_PAGE: Page<RiskAlert> = Pagination.empty<RiskAlert>();

const kindOptions: { value: AlertKind | ""; description: string }[] = [
    {value: "", description: "Todos los tipos"},
    ...(Object.keys(AlertKindLabel) as AlertKind[]).map((key) => ({value: key, description: AlertKindLabel[key]})),
];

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

    return (
        <div className="space-y-6">
            <PageHeader title="Listado de alertas"
                        description="Estudiantes con asistencia baja, ausencias seguidas o notas bajas. Las más graves aparecen primero."/>
            <DataTableCard title="Alertas" description="Se calculan con las reglas del esquema de evaluación de cada curso."
                           filters={
                               <FilterBar>
                                   <FilterDropdown text="Tipo" value={kind} options={kindOptions} wide
                                                   onChange={(value) => {setKind(value); setPage(0);}}/>
                                   <div className="w-full sm:w-[220px]">
                                       <CourseSearchSelect allLabel="Todos los cursos" value={course} onChange={(next) => {setCourse(next); setPage(0);}}/>
                                   </div>
                               </FilterBar>
                           }
                           footer={<Pager page={alerts} onChange={setPage}
                                          onPageSizeChange={(value) => {setSize(value); setPage(0);}}/>}>
                <div className={query.isFetching && !query.isPending ? "relative overflow-x-auto opacity-70 transition-opacity" : "relative overflow-x-auto"}>
                    <table className="table-shell" aria-busy={query.isFetching || undefined}>
                        <caption className="sr-only">Listado de alertas</caption>
                        <thead>
                        <tr>
                            <th scope="col">Estudiante</th>
                            <th scope="col">Curso</th>
                            <th scope="col">Tipo</th>
                            <th scope="col">Detalle</th>
                            <th scope="col">Gravedad</th>
                        </tr>
                        </thead>
                        <tbody>
                        <TableState colSpan={5}
                                    loading={query.isPending}
                                    failed={query.isError && !query.data}
                                    error={query.error}
                                    onRetry={() => void query.refetch()}
                                    errorTitle="No se pudieron cargar las alertas"
                                    empty={!query.isPending && !query.isError && alerts.content.length === 0}
                                    emptyTitle="Sin alertas"
                                    emptyDescription={kind || course ? "Ninguna alerta coincide con los filtros." : "Ningún estudiante está en riesgo en este momento."}
                                    icon="fa-circle-check"/>
                        {alerts.content.map((alert) => (
                            <tr key={`${alert.type}-${alert.studentId}-${alert.courseId}-${alert.assignmentId ?? ""}-${alert.periodCode ?? ""}`}>
                                <td>
                                    <strong>
                                        <PermittedLink authority={AuthorityKey.STUDENTS_VIEW} to={`/students/${alert.studentId}`}
                                                       className="text-[var(--text-primary)] hover:text-[var(--accent)] hover:underline">{alert.studentName}</PermittedLink>
                                    </strong>
                                </td>
                                <td><Link to={`/courses/${alert.courseId}`} className="hover:text-[var(--accent)] hover:underline">{alert.courseName} {alert.courseDivision}</Link></td>
                                <td className="whitespace-nowrap text-sm"><KindLabel kind={alert.type}/></td>
                                <td className="min-w-[16rem] max-w-md whitespace-normal text-sm">
                                    <span className="block">{alert.message}</span>
                                    {alertDetail(alert) && <span className="block text-xs text-[var(--text-tertiary)]">{alertDetail(alert)}</span>}
                                </td>
                                <td><SeverityPill severity={alert.severity}/></td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>
            </DataTableCard>
        </div>
    );
};
