import {useCallback, useMemo, useState} from "react";
import {useSearchParams} from "react-router-dom";
import {keepPreviousData, useQuery} from "@tanstack/react-query";
import {EnrollmentService} from "../../../services/student/enrollment/EnrollmentService.ts";
import {useCurrentPeriod} from "../../../hooks/queries/useCurrentPeriod.ts";
import {queryKeys} from "../../../app/query/queryKeys.ts";
import {PermittedLink} from "../../../components/auth/PermittedLink.tsx";
import {AuthorityKey} from "../../../domain/model/user/authorities.ts";
import {EnrollmentStatusPill} from "../../../components/io/output/pill/EnrollmentStatusPill.tsx";
import {GradeTypePill} from "../../../components/io/output/pill/GradeTypePill.tsx";
import {Pager} from "../../../components/io/input/Pager.tsx";
import {EnrollmentActions, EnrollmentNotes} from "./EnrollmentActions.tsx";
import {EnrollmentBreadcrumb} from "../../breadcrumb/EnrollmentBreadcrumb.tsx";
import {EnrollmentFilter} from "../../../domain/filters/student/EnrollmentFilter.tsx";
import {Page, Pagination} from "../../../domain/filters/Page.ts";
import {Enrollment, EnrollmentStatus} from "../../../domain/student/Enrollment.ts";
import {PageHeader} from "../../../components/ui/layout/PageHeader.tsx";
import {DataTableCard} from "../../../components/ui/data/DataTableCard.tsx";
import {TableState} from "../../../components/ui/data/TableState.tsx";
import {formatDate} from "../../../domain/billing/Invoice.ts";
import {PlainValue} from "../../../domain/types/steoreotype.ts";

const enrollmentService: EnrollmentService = EnrollmentService.instance;
const EMPTY_PAGE: Page<Enrollment> = Pagination.empty<Enrollment>();

export const ListEnrollmentPage = () => {
    const [searchParams] = useSearchParams();
    // ?status=PENDING llega desde el aviso de inscripciones pendientes del inicio.
    const linkedStatus = searchParams.get("status") as EnrollmentStatus | null;
    const initialStatus = linkedStatus && linkedStatus in EnrollmentStatus ? linkedStatus : undefined;
    const [pagination, setPagination] = useState<Pagination>(Pagination.first);
    const [filters, setFilters] = useState<{
        active: boolean;
        periodId?: number;
        periodName?: string;
        status: EnrollmentStatus;
    }>({
        active: true,
        status: initialStatus ?? EnrollmentStatus.ENROLLED,
    });
    const currentPeriod = useCurrentPeriod();
    // Mientras el usuario no elija otro periodo, se usa el periodo actual.
    const effectiveFilters: typeof filters = useMemo(() => ({
        ...filters,
        periodId: filters.periodId ?? currentPeriod.data?.id,
        periodName: filters.periodName ?? currentPeriod.data?.name,
    }), [filters, currentPeriod.data]);

    const enrollmentsQuery = useQuery({
        queryKey: queryKeys.enrollments.list({filters: effectiveFilters, pagination}),
        queryFn: ({signal}) => enrollmentService.withSignal(signal).getAll(effectiveFilters, pagination),
        // Se espera a resolver el periodo actual (con o sin éxito) antes de consultar.
        enabled: !currentPeriod.isPending || currentPeriod.fetchStatus === "idle",
        placeholderData: keepPreviousData,
        meta: {errorMessage: "No se pudieron cargar las inscripciones. Inténtalo de nuevo."},
    });
    const enrollments: Page<Enrollment> = enrollmentsQuery.data ?? EMPTY_PAGE;
    // Solo la primera carga oculta las filas; al refrescar se conservan a la vista.
    const isPageLoading: boolean = enrollmentsQuery.isPending;

    const handlePageChange = (page: number) => {
        setPagination((prev) => ({...prev, page}));
    };

    const handlePageSizeChange = (size: number) => {
        setPagination((prev) => ({...prev, page: 0, size}));
    };

    const handleFilterChange = useCallback((newFilters: Record<string, PlainValue>) => {
        setFilters((current) => ({
            ...current,
            periodId: newFilters.periodId ? Number(newFilters.periodId) : current.periodId,
            status: (newFilters.status as EnrollmentStatus | undefined) ?? current.status,
        }));
        setPagination((prev) => ({...prev, page: 0}));
    }, []);

    return (
        <div className="space-y-6">
            <PageHeader
                title="Listado de inscripciones"
                description="Estudiantes inscritos por año escolar y curso."
            />

            <EnrollmentBreadcrumb selectedPeriodId={effectiveFilters.periodId}/>

            <DataTableCard
                title="Inscripciones"
                description="Filtra por año escolar y estado, y gestiona cada inscripción."
                status={<EnrollmentStatusPill status={filters.status}/>}
                filters={<EnrollmentFilter onFilter={handleFilterChange} selectedPeriodId={effectiveFilters.periodId || ""} initialStatus={initialStatus}/>}
                footer={<Pager onChange={handlePageChange} onPageSizeChange={handlePageSizeChange} page={enrollments}/>}
            >
                <div className="relative overflow-x-auto">
                    <table className={`table-shell ${enrollmentsQuery.isFetching && !isPageLoading ? "opacity-70 transition-opacity" : ""}`}
                           aria-busy={enrollmentsQuery.isFetching || undefined}>
                        <caption className="sr-only">Listado de inscripciones</caption>
                        <thead>
                        <tr>
                            <th scope="col">Matrícula</th>
                            <th scope="col">Estudiante</th>
                            <th scope="col">Curso</th>
                            <th scope="col">Fecha</th>
                            <th scope="col">Estado</th>
                            <th scope="col" className="max-md:!static"><span className="sr-only">Acciones</span></th>
                        </tr>
                        </thead>

                        <tbody>
                        <TableState colSpan={6}
                                    loading={isPageLoading}
                                    failed={enrollmentsQuery.isError && !enrollmentsQuery.data}
                                    error={enrollmentsQuery.error}
                                    onRetry={() => void enrollmentsQuery.refetch()}
                                    errorTitle="No se pudieron cargar las inscripciones"
                                    empty={!isPageLoading && !enrollmentsQuery.isError && enrollments.content.length === 0}
                                    emptyTitle="No se encontraron inscripciones"
                                    emptyDescription="Ajusta el año escolar o el estado para mostrar otros registros."
                                    icon="fa-file-signature"/>

                        {enrollments.content.map((enrollment: Enrollment) => (
                            <tr key={enrollment.id} className={enrollment.status === EnrollmentStatus.WITHDRAWN ? "opacity-75" : undefined}>
                                <td className="whitespace-nowrap"><strong>{enrollment.student.document}</strong></td>
                                <td>
                                    <PermittedLink authority={AuthorityKey.STUDENTS_VIEW} to={`/students/${enrollment.student.id}`}
                                                   title="Ver el detalle del estudiante"
                                                   className="font-semibold hover:text-[var(--accent)] hover:underline" style={{color: "var(--text-primary)"}}>
                                        {[enrollment.student.firstname, enrollment.student.lastname].filter(Boolean).join(" ")}
                                    </PermittedLink>
                                </td>
                                <td>
                                    <span className="flex flex-wrap items-center gap-x-2">
                                        <span className="font-semibold" style={{color: "var(--text-primary)"}}>
                                            {enrollment.course.name} {enrollment.course.division}
                                        </span>
                                        {enrollment.course.type && <GradeTypePill type={enrollment.course.type}/>}
                                    </span>
                                    {enrollment.course.specialization?.name && (
                                        <span className="block text-xs text-[var(--text-tertiary)]">{enrollment.course.specialization.name}</span>
                                    )}
                                </td>
                                <td className="whitespace-nowrap">{formatDate(enrollment.date)}</td>
                                <td className="min-w-[9rem]">
                                    <EnrollmentStatusPill status={enrollment.status} sectionChanged={enrollment.sectionChanged}/>
                                    <EnrollmentNotes enrollment={enrollment}/>
                                </td>
                                {/* Con varias acciones la columna no se fija en teléfono: taparía la tabla. */}
                                <td className="text-right"><EnrollmentActions enrollment={enrollment}/></td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>
            </DataTableCard>
        </div>
    );
};
