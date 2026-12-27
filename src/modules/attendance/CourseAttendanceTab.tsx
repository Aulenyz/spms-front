import {Fragment, useId, useMemo, useState} from "react";
import {keepPreviousData, useQuery} from "@tanstack/react-query";

import {queryKeys} from "../../app/query/queryKeys.ts";
import {AttendanceService} from "../../services/attendance/AttendanceService.ts";
import {AttendanceStudentRow, AttendanceTally, formatLocalDate, formatPct} from "../../domain/attendance/Attendance.ts";
import {CourseAcademicAssignment} from "../../domain/model/course/Course.ts";
import {Page, Pageable} from "../../domain/filters/Page.ts";
import {DetailSection} from "../../components/ui/detail/DetailSection.tsx";
import {TableState} from "../../components/ui/data/TableState.tsx";
import {TableDetailAction} from "../../components/ui/data/TableDetailAction.tsx";
import {StatusDot} from "../../components/ui/data/StatusDot.tsx";
import {FilterBar, FilterDropdown} from "../../components/ui/data/FilterBar.tsx";
import {Pager} from "../../components/io/input/Pager.tsx";
import {SearchSelect} from "../../components/io/input/SearchSelect.tsx";
import {PermittedLink} from "../../components/auth/PermittedLink.tsx";
import {AuthorityKey} from "../../domain/model/user/authorities.ts";
import {AttendanceBar} from "./AttendanceBar.tsx";

const service = AttendanceService.instance;

const currentMonth = (): string => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
};

/** "Septiembre de 2026" a partir de "2026-09". */
const monthLabel = (month: string): string => {
    const [year, number] = month.split("-").map(Number);
    const text = new Date(year, number - 1, 1).toLocaleDateString("es", {month: "long", year: "numeric"});
    return text.charAt(0).toUpperCase() + text.slice(1);
};

/** Meses "yyyy-MM" entre dos fechas, del más reciente al más antiguo. */
const monthsBetween = (from: string, to: string): string[] => {
    const [fromYear, fromMonth] = from.split("-").map(Number);
    const [toYear, toMonth] = to.split("-").map(Number);
    const total = (toYear - fromYear) * 12 + toMonth - fromMonth + 1;
    return Array.from({length: Math.max(0, total)}, (_, index) => {
        const date = new Date(toYear, toMonth - 1 - index, 1);
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    });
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
    const [subjectTerm, setSubjectTerm] = useState("");
    const [onlyRisk, setOnlyRisk] = useState(false);
    const [page, setPage] = useState(0);
    const [size, setSize] = useState(10);
    const [expanded, setExpanded] = useState<Set<number>>(new Set());
    const subjectFieldId = useId();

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

    // Los meses salen del año escolar del resumen; el elegido se conserva aunque aún no haya llegado.
    const months = summary ? monthsBetween(summary.from, summary.to) : [];
    if (month && !months.includes(month)) months.unshift(month);
    const subjectOptions = [
        {value: "" as string | number, description: "Todas las materias"},
        ...assignments
            .map((item) => ({value: item.id as number, description: item.subject?.name ?? "Materia"}))
            .filter((option) => option.description.toLocaleLowerCase("es").includes(subjectTerm.trim().toLocaleLowerCase("es"))),
    ];

    return (
        <DetailSection
            title="Asistencia"
            description={summary
                ? `Del ${formatLocalDate(summary.from)} al ${formatLocalDate(summary.to)}. Riesgo si el porcentaje es menor a ${formatPct(summary.minAttendancePct)}; cada ${summary.tardiesPerAbsence} tardanzas cuentan como una ausencia y las excusas aprobadas no cuentan. «Ausencias» son las efectivas: las faltas más las que suman las tardanzas.`
                : "Porcentaje de asistencia por estudiante, del mes y del año escolar."}
            flush
        >
            <div className="px-3 pt-3 sm:px-4 sm:pt-4 lg:px-5">
                <FilterBar>
                    <FilterDropdown text="Mes" value={month} wide
                                    options={[{value: "", description: "Todo el año escolar"},
                                        ...months.map((value) => ({value, description: monthLabel(value)}))]}
                                    onChange={(value) => {setMonth(value); setPage(0);}}/>
                    {bySubject && assignments.length > 0 && (
                        <div className="w-full sm:w-[220px]">
                            <label htmlFor={subjectFieldId} className="sr-only">Materia</label>
                            <SearchSelect id={subjectFieldId} text="Todas las materias" hasError={false} portal value={assignmentId ?? ""}
                                          options={subjectOptions} onSearch={setSubjectTerm} searchDelay={0} className="w-full"
                                          onSelect={(selected) => {
                                              setAssignmentId(selected ? Number(selected) : undefined);
                                              setSubjectTerm("");
                                              setPage(0);
                                          }}/>
                        </div>
                    )}
                    <FilterDropdown text="Riesgo" value={onlyRisk ? "risk" : ""} wide
                                    options={[{value: "", description: "Todos los estudiantes"},
                                        {value: "risk", description: atRiskCount > 0 ? `Solo en riesgo (${atRiskCount})` : "Solo en riesgo"}]}
                                    onChange={(value) => {setOnlyRisk(value === "risk"); setPage(0);}}/>
                </FilterBar>
            </div>

            {/* Margen en vez de relleno: así la columna fija llega hasta el borde del desplazamiento. */}
            <div className={`relative mx-3 overflow-x-auto py-3 sm:mx-4 sm:py-4 lg:mx-5 lg:py-5 ${query.isFetching && !query.isPending ? "opacity-70 transition-opacity" : ""}`}>
                <table className="table-shell" aria-busy={query.isFetching || undefined}>
                    <caption className="sr-only">Asistencia del curso por estudiante</caption>
                    <thead>
                    <tr>
                        <th scope="col" rowSpan={2}>Estudiante</th>
                        {showMonth && <th scope="colgroup" colSpan={4} className="text-center">{monthLabel(month)}</th>}
                        <th scope="colgroup" colSpan={4} className="text-center">Año escolar</th>
                        {bySubject && <th scope="col" rowSpan={2} className="sticky right-0"><span className="sr-only">Detalle por materia</span></th>}
                    </tr>
                    <tr>
                        {showMonth && <>
                            <th scope="col">Asistencia</th>
                            <th scope="col" className="text-center">Tardanzas</th>
                            <th scope="col" className="text-center">Ausencias</th>
                            <th scope="col" className="text-center">Excusas</th>
                        </>}
                        <th scope="col">Asistencia</th>
                        <th scope="col" className="text-center">Tardanzas</th>
                        <th scope="col" className="text-center">Ausencias</th>
                        {/* Último de su fila, pero no es la columna de acciones: no se fija en teléfono. */}
                        <th scope="col" className="text-center max-md:!static">Excusas</th>
                    </tr>
                    </thead>
                    <tbody>
                    <TableState colSpan={columns}
                                loading={query.isPending}
                                failed={query.isError && !summary}
                                error={query.error}
                                onRetry={() => void query.refetch()}
                                errorTitle="No se pudo cargar la asistencia"
                                empty={!query.isPending && Boolean(summary) && rows.length === 0}
                                emptyTitle={onlyRisk ? "Nadie está en riesgo" : "Sin estudiantes"}
                                emptyDescription={onlyRisk ? "Ningún estudiante está por debajo del mínimo de asistencia."
                                    : "Este curso todavía no tiene estudiantes inscritos con asistencia."}
                                icon="fa-clipboard-user"/>
                    {visible.map((row) => {
                        const name = `${row.lastname}, ${row.firstname}`;
                        const open = expanded.has(row.studentId);
                        return (
                            <Fragment key={row.studentId}>
                                <tr style={row.atRisk ? {background: "var(--danger-soft)"} : undefined}>
                                    <td>
                                        <strong className="me-2">
                                            <PermittedLink authority={AuthorityKey.STUDENTS_VIEW} to={`/students/${row.studentId}`}
                                                           className="text-[var(--text-primary)] hover:text-[var(--accent)] hover:underline">{name}</PermittedLink>
                                        </strong>
                                        <span className="inline-flex flex-wrap gap-2 text-xs">
                                            {row.atRisk && <StatusDot tone="danger">En riesgo</StatusDot>}
                                            {row.withdrawnOn && <StatusDot tone="muted">Retirado {formatLocalDate(row.withdrawnOn)}</StatusDot>}
                                        </span>
                                        {row.document && <span className="block text-xs text-[var(--text-tertiary)]">{row.document}</span>}
                                    </td>
                                    {showMonth && (row.monthTally
                                        ? <TallyCells tally={row.monthTally} label={`Asistencia de ${name} en el mes`}/>
                                        : <td colSpan={4}/>)}
                                    <TallyCells tally={row.year} label={`Asistencia de ${name} en el año`}/>
                                    {bySubject && (
                                        // La tabla no cabe entera: el detalle queda a la vista sin desplazarse.
                                        <td className="sticky right-0 text-right shadow-[-10px_0_10px_-10px_rgba(0,0,0,0.25)]"
                                            style={{background: row.atRisk ? "linear-gradient(var(--danger-soft), var(--danger-soft)), var(--surface)" : "var(--surface)"}}>
                                            {row.subjects.length > 0 && (
                                                <TableDetailAction expanded={open} onClick={() => toggle(row.studentId)}
                                                                   ariaLabel={`${open ? "Ocultar" : "Ver"} asistencia por materia de ${name}`}/>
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
            </div>
            {rows.length > 0 && (
                <div className="px-3 pb-3 sm:px-4 lg:px-5">
                    <Pager page={pageInfo} onChange={setPage}
                           onPageSizeChange={(value) => {setSize(value); setPage(0);}}/>
                </div>
            )}
        </DetailSection>
    );
};
