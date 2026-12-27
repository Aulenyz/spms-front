import {useMemo, useState} from "react";
import {keepPreviousData, useQuery} from "@tanstack/react-query";
import {Link} from "react-router-dom";

import {queryKeys} from "../../app/query/queryKeys.ts";
import {AbsenceExcuseService} from "../../services/attendance/AttendanceService.ts";
import {AbsenceExcuse, AbsenceExcuseFilters, ExcuseStatus, ExcuseStatusLabel, formatLocalDate} from "../../domain/attendance/Attendance.ts";
import {Course} from "../../domain/model/course/Course.ts";
import {Page, Pagination} from "../../domain/filters/Page.ts";
import {PageHeader} from "../../components/ui/layout/PageHeader.tsx";
import {DataTableCard} from "../../components/ui/data/DataTableCard.tsx";
import {PageToolbar} from "../../components/ui/data/PageToolbar.tsx";
import {TableState} from "../../components/ui/data/TableState.tsx";
import {FilterBar, FilterDropdown} from "../../components/ui/data/FilterBar.tsx";
import {StatusDot, StatusTone} from "../../components/ui/data/StatusDot.tsx";
import {Button} from "../../components/ui/Button.tsx";
import {Pager} from "../../components/io/input/Pager.tsx";
import {DatePicker} from "../../components/io/DatePicker.tsx";
import {PermittedLink} from "../../components/auth/PermittedLink.tsx";
import {AuthorityKey} from "../../domain/model/user/authorities.ts";
import {useAuthContext} from "../../contexts/AuthContext.tsx";
import {ExcuseFormModal} from "./ExcuseFormModal.tsx";
import {ExcuseDecision, ExcuseResolutionModal} from "./ExcuseResolutionModal.tsx";
import {CourseSearchSelect} from "../../components/io/input/business/CourseSearchSelect.tsx";

const service = AbsenceExcuseService.instance;
const EMPTY_PAGE: Page<AbsenceExcuse> = Pagination.empty<AbsenceExcuse>();
const STATUS_TONE: Record<ExcuseStatus, StatusTone> = {
    PENDING: "warning",
    APPROVED: "success",
    REJECTED: "danger",
};

const statusOptions: { value: ExcuseStatus | ""; description: string }[] = [
    {value: "", description: "Todos los estados"},
    ...(Object.keys(ExcuseStatusLabel) as ExcuseStatus[]).map((key) => ({value: key, description: ExcuseStatusLabel[key]})),
];

export const ExcuseListPage = () => {
    const {hasAuthority} = useAuthContext();
    const canManage = hasAuthority(AuthorityKey.EXCUSE_MANAGE);
    const [status, setStatus] = useState<ExcuseStatus | "">("PENDING");
    const [course, setCourse] = useState<Course | null>(null);
    const [from, setFrom] = useState("");
    const [to, setTo] = useState("");
    const [page, setPage] = useState(0);
    const [size, setSize] = useState(10);
    const [creating, setCreating] = useState(false);
    const [resolving, setResolving] = useState<{ excuse: AbsenceExcuse; decision: ExcuseDecision } | null>(null);

    const invalidRange = Boolean(from && to && to < from);
    const filters: AbsenceExcuseFilters = useMemo(() => ({
        status: status || undefined, courseId: course?.id, from: from || undefined, to: to || undefined,
    }), [status, course, from, to]);

    const query = useQuery({
        queryKey: queryKeys.excuses.list({filters, page, size}),
        queryFn: ({signal}) => service.withSignal(signal).search(filters, page, size),
        enabled: !invalidRange,
        placeholderData: keepPreviousData,
        meta: {silent: true},
    });
    const excuses = query.data ?? EMPTY_PAGE;
    const reset = () => setPage(0);
    const columns = canManage ? 6 : 5;
    const loading = !invalidRange && query.isPending;
    const failed = !invalidRange && query.isError && !query.data;
    const rows = invalidRange ? [] : excuses.content;

    const filterBar = (
        <FilterBar>
            <FilterDropdown text="Estado" value={status} options={statusOptions}
                            onChange={(value) => {setStatus(value); reset();}}/>
            <div className="w-full sm:w-[220px]">
                <CourseSearchSelect allLabel="Todos los cursos" value={course} onChange={(next) => {setCourse(next); reset();}}/>
            </div>
            <div role="group" aria-label="Desde" className="w-full sm:w-[200px]">
                <DatePicker value={from} max={to || undefined} placeholder="Desde" clearable
                            onChange={(value) => {setFrom(value); reset();}}/>
            </div>
            <div role="group" aria-label="Hasta" className="w-full sm:w-[200px]">
                <DatePicker value={to} min={from || undefined} placeholder="Hasta" clearable
                            onChange={(value) => {setTo(value); reset();}}/>
            </div>
        </FilterBar>
    );

    return (
        <div className="space-y-6">
            <PageHeader title="Listado de excusas"
                        description="Registra y resuelve las excusas de inasistencia. Una excusa aprobada hace que esas ausencias y tardanzas no cuenten."/>

            {canManage && (
                <PageToolbar>
                    <Button size="sm" leadingIcon="fa-plus" onClick={() => setCreating(true)}>Nueva excusa</Button>
                </PageToolbar>
            )}

            <DataTableCard title="Excusas" description="Revisa las excusas registradas y resuelve las pendientes." filters={filterBar}
                           footer={<Pager page={excuses} onChange={setPage}
                                          onPageSizeChange={(value) => {setSize(value); reset();}}/>}>
                <div className={query.isFetching && !query.isPending ? "relative overflow-x-auto opacity-70 transition-opacity" : "relative overflow-x-auto"}>
                    <table className="table-shell" aria-busy={query.isFetching || undefined}>
                        <caption className="sr-only">Listado de excusas</caption>
                        <thead>
                        <tr>
                            <th scope="col">Estudiante</th>
                            <th scope="col">Curso</th>
                            <th scope="col">Fechas</th>
                            <th scope="col">Motivo</th>
                            <th scope="col">Estado</th>
                            {canManage && <th scope="col"><span className="sr-only">Acciones</span></th>}
                        </tr>
                        </thead>
                        <tbody>
                        <TableState colSpan={columns}
                                    loading={loading}
                                    failed={failed}
                                    error={query.error}
                                    onRetry={() => void query.refetch()}
                                    errorTitle="No se pudieron cargar las excusas"
                                    empty={!loading && !failed && rows.length === 0}
                                    emptyTitle={invalidRange ? "El rango de fechas es inválido" : "No hay excusas para mostrar"}
                                    emptyDescription={invalidRange ? "La fecha inicial no puede ser posterior a la final."
                                        : status === "PENDING" && !course && !from && !to
                                            ? "No hay excusas pendientes. Cambia el estado para ver las ya resueltas."
                                            : "Ninguna excusa coincide con los filtros."}
                                    icon={invalidRange ? "fa-calendar-xmark" : "fa-file-circle-check"}/>
                        {rows.map((excuse) => (
                            <tr key={excuse.id}>
                                <td>
                                    <strong>
                                        <PermittedLink authority={AuthorityKey.STUDENTS_VIEW} to={`/students/${excuse.studentId}`}
                                                       className="text-[var(--text-primary)] hover:text-[var(--accent)] hover:underline">{excuse.studentName}</PermittedLink>
                                    </strong>
                                    <span className="block text-xs text-[var(--text-tertiary)]">Registrada {formatLocalDate(excuse.createdAt)}</span>
                                </td>
                                <td><Link to={`/courses/${excuse.courseId}`} className="hover:text-[var(--accent)] hover:underline">{excuse.courseName} {excuse.courseDivision}</Link></td>
                                <td className="whitespace-nowrap text-sm">
                                    {excuse.startDate === excuse.endDate ? formatLocalDate(excuse.startDate)
                                        : <>{formatLocalDate(excuse.startDate)}<span className="block text-xs text-[var(--text-tertiary)]">al {formatLocalDate(excuse.endDate)}</span></>}
                                </td>
                                <td className="min-w-[14rem] max-w-xs whitespace-normal text-sm">
                                    <span className="line-clamp-2" title={excuse.reason}>{excuse.reason}</span>
                                    {excuse.supportUrl && (
                                        <a href={excuse.supportUrl} target="_blank" rel="noopener noreferrer" className="table-link text-xs">
                                            <i className="fa fa-paperclip me-1" aria-hidden="true"/>Ver soporte
                                        </a>
                                    )}
                                </td>
                                <td>
                                    <StatusDot tone={STATUS_TONE[excuse.status]}>{ExcuseStatusLabel[excuse.status]}</StatusDot>
                                    {excuse.status !== "PENDING" && (
                                        <span className="mt-1 block text-xs text-[var(--text-tertiary)]">
                                            {excuse.resolvedByName ?? "-"}{excuse.resolvedAt ? ` · ${formatLocalDate(excuse.resolvedAt)}` : ""}
                                            {excuse.resolutionNote && <span className="block" title={excuse.resolutionNote}>{excuse.resolutionNote}</span>}
                                        </span>
                                    )}
                                </td>
                                {canManage && (
                                    <td className="text-right">
                                        {excuse.status === "PENDING" && (
                                            <span className="inline-flex flex-wrap justify-end gap-1">
                                                <button type="button" className="table-link" onClick={() => setResolving({excuse, decision: "approve"})}
                                                        aria-label={`Aprobar excusa de ${excuse.studentName}`}>Aprobar</button>
                                                <button type="button" className="table-link text-[var(--danger)]" onClick={() => setResolving({excuse, decision: "reject"})}
                                                        aria-label={`Rechazar excusa de ${excuse.studentName}`}>Rechazar</button>
                                            </span>
                                        )}
                                    </td>
                                )}
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>
            </DataTableCard>

            {canManage && <ExcuseFormModal open={creating} onClose={() => setCreating(false)}/>}
            {canManage && <ExcuseResolutionModal excuse={resolving?.excuse ?? null} decision={resolving?.decision ?? "approve"} onClose={() => setResolving(null)}/>}
        </div>
    );
};
