import {Fragment, useMemo, useState} from "react";
import {keepPreviousData, useQuery} from "@tanstack/react-query";

import {queryKeys} from "../../app/query/queryKeys.ts";
import {AttendanceService} from "../../services/attendance/AttendanceService.ts";
import {AttendanceStudentRow, AttendanceTally, formatLocalDate, formatPct} from "../../domain/attendance/Attendance.ts";
import {CourseAcademicAssignment} from "../../domain/model/course/Course.ts";
import {Page, Pageable} from "../../domain/filters/Page.ts";
import {DetailSection} from "../../components/ui/detail/DetailSection.tsx";
import {EmptyState} from "../../components/ui/feedback/EmptyState.tsx";
import {LoadingContent} from "../../components/io/output/LoadingContent.tsx";
import {Pager} from "../../components/io/input/Pager.tsx";
import {PermittedLink} from "../../components/auth/PermittedLink.tsx";
import {AuthorityKey} from "../../domain/model/user/authorities.ts";
import {apiErrorMessage} from "../../utils/apiError.ts";
import {AttendanceBar} from "./AttendanceBar.tsx";

const service = AttendanceService.instance;
const PAGE_SIZES = [20, 40, 100];

const currentMonth = (): string => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
};

const TallyCells = ({tally, label}: { tally: AttendanceTally; label: string }) => (
    <>
        <td><AttendanceBar pct={tally.attendancePct} atRisk={tally.atRisk} label={label}/></td>
        <td className="text-center tabular-nums">{tally.late}</td>
        <td className="text-center font-semibold tabular-nums">{tally.effectiveAbsences}</td>
        <td className="text-center tabular-nums">{tally.excused}</td>
    </>
);

/** Asistencia del curso (solo lectura): resumen mensual y anual por estudiante, con los que están en riesgo resaltados. */
export const CourseAttendanceTab = ({courseId, assignments}: { courseId: string; assignments: CourseAcademicAssignment[] }) => {
    const [month, setMonth] = useState<string>(currentMonth);
    const [assignmentId, setAssignmentId] = useState<number | undefined>();
    const [onlyRisk, setOnlyRisk] = useState(false);
    const [page, setPage] = useState(0);
    const [size, setSize] = useState(PAGE_SIZES[0]);
    const [expanded, setExpanded] = useState<Set<number>>(new Set());

    const query = useQuery({
        queryKey: queryKeys.attendance.summary(courseId, month, assignmentId),
        queryFn: ({signal}) => service.withSignal(signal).summary(courseId, month, assignmentId),
        placeholderData: keepPreviousData,
        meta: {silent: true},
    });
    const summary = query.data;
    const bySubject = summary?.mode === "SUBJECT";

    const rows: AttendanceStudentRow[] = useMemo(
        () => (summary?.students ?? []).filter((row) => !onlyRisk || row.atRisk), [summary, onlyRisk]);
    const atRiskCount = useMemo(() => (summary?.students ?? []).filter((row) => row.atRisk).length, [summary]);
    const visible = rows.slice(page * size, page * size + size);
    const pageInfo: Page<AttendanceStudentRow> = {
        content: visible,
        page: {...new Pageable(), size, number: page, totalElements: rows.length, totalPages: Math.max(1, Math.ceil(rows.length / size))},
    };

    const toggle = (studentId: number) => setExpanded((prev) => {
        const next = new Set(prev);
        if (!next.delete(studentId)) next.add(studentId);
        return next;
    });
    const showMonth = Boolean(month);
    const columns = 1 + (showMonth ? 4 : 0) + 4 + (bySubject ? 1 : 0);

    const filters = (
        <div className="flex flex-wrap items-end gap-3">
            <label className="block text-xs font-semibold" style={{color: "var(--text-secondary)"}}>
                <span className="mb-1 block">Mes</span>
                <span className="flex items-center gap-1.5">
                    <input type="month" className="input input-sm" value={month} max={currentMonth()}
                           onChange={(event) => {setMonth(event.target.value); setPage(0);}}/>
                    {month && <button type="button" className="btn btn-sm" onClick={() => {setMonth(""); setPage(0);}}>Solo año</button>}
                </span>
            </label>
            {bySubject && assignments.length > 0 && (
                <label className="block text-xs font-semibold" style={{color: "var(--text-secondary)"}}>
                    <span className="mb-1 block">Materia</span>
                    <select className="select" value={assignmentId ?? ""}
                            onChange={(event) => {setAssignmentId(event.target.value ? Number(event.target.value) : undefined); setPage(0);}}>
                        <option value="">Todas las materias</option>
                        {assignments.map((item) => <option key={item.id} value={item.id}>{item.subject?.name ?? "Materia"}</option>)}
                    </select>
                </label>
            )}
            <label className="flex items-center gap-2 pb-2 text-sm">
                <input type="checkbox" checked={onlyRisk} onChange={(event) => {setOnlyRisk(event.target.checked); setPage(0);}}/>
                Solo en riesgo{atRiskCount > 0 && <span className="detail-badge">{atRiskCount}</span>}
            </label>
        </div>
    );

    return (
        <DetailSection
            title="Asistencia"
            description={summary
                ? `Del ${formatLocalDate(summary.from)} al ${formatLocalDate(summary.to)}. Riesgo si el porcentaje es menor a ${formatPct(summary.minAttendancePct)}; cada ${summary.tardiesPerAbsence} tardanzas cuentan como una ausencia y las excusas aprobadas no cuentan. «Ausencias» son las efectivas: las faltas más las que suman las tardanzas.`
                : "Porcentaje de asistencia por estudiante, del mes y del año escolar."}
            flush
            actions={filters}
        >
            {query.isPending ? <LoadingContent loading className="py-16"/> : query.isError && !summary ? (
                <div className="space-y-3 p-5 text-center">
                    <EmptyState title="No se pudo cargar la asistencia" icon="fa-triangle-exclamation"
                                description={apiErrorMessage(query.error, "Revisa tu conexión e inténtalo de nuevo.")}/>
                    <button type="button" className="btn btn-sm" disabled={query.isFetching} onClick={() => void query.refetch()}>
                        <i className={query.isFetching ? "fa fa-spinner fa-spin" : "fa fa-rotate-right"}/>Reintentar
                    </button>
                </div>
            ) : rows.length === 0 ? (
                <div className="p-5">
                    <EmptyState title={onlyRisk ? "Nadie está en riesgo" : "Sin estudiantes"} icon="fa-clipboard-user"
                                description={onlyRisk ? "Ningún estudiante está por debajo del mínimo de asistencia."
                                    : "Este curso todavía no tiene estudiantes inscritos con asistencia."}/>
                </div>
            ) : (
                <div className={query.isFetching ? "opacity-70 transition-opacity" : undefined}>
                    <table className="table-shell">
                        <thead>
                        <tr>
                            <th rowSpan={2}>Estudiante</th>
                            {showMonth && <th colSpan={4} className="text-center">Mes {month}</th>}
                            <th colSpan={4} className="text-center">Año escolar</th>
                            {bySubject && <th rowSpan={2} className="w-12"><span className="sr-only">Detalle por materia</span></th>}
                        </tr>
                        <tr>
                            {showMonth && <><th>Asistencia</th><th className="text-center">Tardanzas</th><th className="text-center">Ausencias</th><th className="text-center">Excusas</th></>}
                            <th>Asistencia</th><th className="text-center">Tardanzas</th><th className="text-center">Ausencias</th><th className="text-center">Excusas</th>
                        </tr>
                        </thead>
                        <tbody>
                        {visible.map((row) => {
                            const name = `${row.lastname}, ${row.firstname}`;
                            const open = expanded.has(row.studentId);
                            return (
                                <Fragment key={row.studentId}>
                                    <tr style={row.atRisk ? {background: "var(--danger-soft)"} : undefined}>
                                        <td>
                                            <PermittedLink authority={AuthorityKey.STUDENTS_VIEW} to={`/students/${row.studentId}`}
                                                           className="font-semibold text-[var(--text-primary)] hover:text-[var(--accent)] hover:underline">{name}</PermittedLink>
                                            {row.atRisk && <span className="billing-pill billing-pill-danger ms-2">En riesgo</span>}
                                            {row.withdrawnOn && <span className="billing-pill billing-pill-muted ms-2">Retirado {formatLocalDate(row.withdrawnOn)}</span>}
                                            {row.document && <span className="block text-xs text-[var(--text-tertiary)]">{row.document}</span>}
                                        </td>
                                        {showMonth && row.monthTally && <TallyCells tally={row.monthTally} label={`Asistencia de ${name} en el mes`}/>}
                                        <TallyCells tally={row.year} label={`Asistencia de ${name} en el año`}/>
                                        {bySubject && (
                                            <td className="text-right">
                                                {row.subjects.length > 0 && (
                                                    <button type="button" className="row-action" aria-expanded={open}
                                                            aria-label={`${open ? "Ocultar" : "Ver"} asistencia por materia de ${name}`}
                                                            onClick={() => toggle(row.studentId)}>
                                                        <i className={`fa ${open ? "fa-chevron-up" : "fa-chevron-down"}`}/>
                                                    </button>
                                                )}
                                            </td>
                                        )}
                                    </tr>
                                    {open && row.subjects.map((subject) => (
                                        <tr key={`${row.studentId}-${subject.assignmentId}`} style={{background: "var(--surface-muted)"}}>
                                            <td className="ps-8 text-sm">{subject.subject ?? "General"}</td>
                                            <td colSpan={columns - 1} className="text-sm">
                                                <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
                                                    <div className="w-44"><AttendanceBar pct={subject.tally.attendancePct} atRisk={subject.tally.atRisk}
                                                                                          label={`Asistencia en ${subject.subject ?? "general"}`}/></div>
                                                    <span>Tardanzas: <strong>{subject.tally.late}</strong></span>
                                                    <span>Ausencias efectivas: <strong>{subject.tally.effectiveAbsences}</strong></span>
                                                    <span>Excusadas: <strong>{subject.tally.excused}</strong></span>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </Fragment>
                            );
                        })}
                        </tbody>
                    </table>
                    <div className="border-t px-4 py-3" style={{borderColor: "var(--border-soft)"}}>
                        <Pager page={pageInfo} pageSizeOptions={PAGE_SIZES} onChange={setPage}
                               onPageSizeChange={(value) => {setSize(value); setPage(0);}}/>
                    </div>
                </div>
            )}
        </DetailSection>
    );
};
