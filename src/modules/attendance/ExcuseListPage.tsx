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
import {EmptyState} from "../../components/ui/feedback/EmptyState.tsx";
import {LoadingContent} from "../../components/io/output/LoadingContent.tsx";
import {Pager} from "../../components/io/input/Pager.tsx";
import {DatePicker} from "../../components/io/DatePicker.tsx";
import {CourseSearchSelect} from "../../components/io/input/business/CourseSearchSelect.tsx";
import {PermittedLink} from "../../components/auth/PermittedLink.tsx";
import {AuthorityKey} from "../../domain/model/user/authorities.ts";
import {useAuthContext} from "../../contexts/AuthContext.tsx";
import {apiErrorMessage} from "../../utils/apiError.ts";
import {ExcuseFormModal} from "./ExcuseFormModal.tsx";
import {ExcuseDecision, ExcuseResolutionModal} from "./ExcuseResolutionModal.tsx";

const service = AbsenceExcuseService.instance;
const EMPTY_PAGE: Page<AbsenceExcuse> = Pagination.empty<AbsenceExcuse>();
const STATUS_PILL: Record<ExcuseStatus, string> = {
    PENDING: "billing-pill billing-pill-warning",
    APPROVED: "billing-pill billing-pill-success",
    REJECTED: "billing-pill billing-pill-danger",
};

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

    const filterBar = (
        <div className="flex flex-wrap items-end gap-3">
            <label className="block w-full text-xs font-semibold sm:w-40" style={{color: "var(--text-secondary)"}}>
                <span className="mb-1 block">Estado</span>
                <select className="select" value={status} onChange={(event) => {setStatus(event.target.value as ExcuseStatus | ""); reset();}}>
                    <option value="">Todos</option>
                    {(Object.keys(ExcuseStatusLabel) as ExcuseStatus[]).map((key) => <option key={key} value={key}>{ExcuseStatusLabel[key]}</option>)}
                </select>
            </label>
            <div className="w-full sm:w-64">
                <span className="mb-1 block text-xs font-semibold" style={{color: "var(--text-secondary)"}}>Curso</span>
                <CourseSearchSelect value={course} onChange={(next) => {setCourse(next); reset();}}/>
            </div>
            <DatePicker className="w-full sm:w-48" label="Desde" value={from} max={to || undefined} placeholder="Cualquier fecha" clearable
                        onChange={(value) => {setFrom(value); reset();}}/>
            <DatePicker className="w-full sm:w-48" label="Hasta" value={to} min={from || undefined} placeholder="Cualquier fecha" clearable
                        onChange={(value) => {setTo(value); reset();}}/>
            {(status !== "PENDING" || course || from || to) && (
                <button type="button" className="btn btn-sm mb-0.5" onClick={() => {setStatus("PENDING"); setCourse(null); setFrom(""); setTo(""); reset();}}>
                    Restablecer
                </button>
            )}
        </div>
    );

    return (
        <div className="space-y-6">
            <PageHeader title="Excusas de inasistencia"
                        description="Registra y resuelve las excusas de los estudiantes. Una excusa aprobada hace que esas ausencias y tardanzas no cuenten."
                        actions={canManage && <button type="button" className="btn btn-primary" onClick={() => setCreating(true)}>
                            <i className="fa fa-plus"/>Nueva excusa
                        </button>}/>

            <DataTableCard title="Listado de excusas" description="Filtra por estado, curso y fechas." filters={filterBar} filtersLayout="row"
                           footer={excuses.content.length > 0 && <Pager page={excuses} onChange={setPage}
                                                                        onPageSizeChange={(value) => {setSize(value); reset();}}/>}>
                {invalidRange ? (
                    <EmptyState title="El rango de fechas es inválido" icon="fa-calendar-xmark" description="La fecha inicial no puede ser posterior a la final."/>
                ) : query.isPending ? <LoadingContent loading className="py-16"/> : query.isError && !query.data ? (
                    <div className="space-y-3 p-5 text-center">
                        <EmptyState title="No se pudieron cargar las excusas" icon="fa-triangle-exclamation"
                                    description={apiErrorMessage(query.error, "Revisa tu conexión e inténtalo de nuevo.")}/>
                        <button type="button" className="btn btn-sm" disabled={query.isFetching} onClick={() => void query.refetch()}>
                            <i className={query.isFetching ? "fa fa-spinner fa-spin" : "fa fa-rotate-right"}/>Reintentar
                        </button>
                    </div>
                ) : excuses.content.length === 0 ? (
                    <EmptyState title="No hay excusas para mostrar" icon="fa-file-circle-check"
                                description={status === "PENDING" && !course && !from && !to
                                    ? "No hay excusas pendientes. Cambia el estado para ver las ya resueltas."
                                    : "Ninguna excusa coincide con los filtros."}/>
                ) : (
                    <div className={query.isFetching ? "overflow-x-auto opacity-70 transition-opacity" : "overflow-x-auto"}>
                        <table className="table-shell">
                            <thead>
                            <tr>
                                <th>Estudiante</th><th>Curso</th><th>Fechas</th><th>Motivo</th><th>Estado</th>
                                {canManage && <th className="w-32"><span className="sr-only">Acciones</span></th>}
                            </tr>
                            </thead>
                            <tbody>
                            {excuses.content.map((excuse) => (
                                <tr key={excuse.id}>
                                    <td>
                                        <PermittedLink authority={AuthorityKey.STUDENTS_VIEW} to={`/students/${excuse.studentId}`}
                                                       className="font-semibold text-[var(--text-primary)] hover:text-[var(--accent)] hover:underline">{excuse.studentName}</PermittedLink>
                                        <span className="block text-xs text-[var(--text-tertiary)]">Registrada {formatLocalDate(excuse.createdAt)}</span>
                                    </td>
                                    <td><Link to={`/courses/${excuse.courseId}`} className="hover:text-[var(--accent)] hover:underline">{excuse.courseName} {excuse.courseDivision}</Link></td>
                                    <td className="whitespace-nowrap text-sm">
                                        {excuse.startDate === excuse.endDate ? formatLocalDate(excuse.startDate)
                                            : <>{formatLocalDate(excuse.startDate)}<span className="block text-xs text-[var(--text-tertiary)]">al {formatLocalDate(excuse.endDate)}</span></>}
                                    </td>
                                    <td className="max-w-xs text-sm">
                                        <span className="line-clamp-2" title={excuse.reason}>{excuse.reason}</span>
                                        {excuse.supportUrl && (
                                            <a href={excuse.supportUrl} target="_blank" rel="noopener noreferrer" className="table-link text-xs">
                                                <i className="fa fa-paperclip me-1"/>Ver soporte
                                            </a>
                                        )}
                                    </td>
                                    <td>
                                        <span className={STATUS_PILL[excuse.status]}>{ExcuseStatusLabel[excuse.status]}</span>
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
                                                <span className="inline-flex gap-1">
                                                    <button type="button" className="btn btn-sm btn-success" onClick={() => setResolving({excuse, decision: "approve"})}
                                                            aria-label={`Aprobar excusa de ${excuse.studentName}`}>Aprobar</button>
                                                    <button type="button" className="btn btn-sm text-[var(--danger)]" onClick={() => setResolving({excuse, decision: "reject"})}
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
                )}
            </DataTableCard>

            {canManage && <ExcuseFormModal open={creating} onClose={() => setCreating(false)}/>}
            {canManage && <ExcuseResolutionModal excuse={resolving?.excuse ?? null} decision={resolving?.decision ?? "approve"} onClose={() => setResolving(null)}/>}
        </div>
    );
};
