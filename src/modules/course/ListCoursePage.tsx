import {useCallback, useMemo, useState} from "react";
import {keepPreviousData, useQuery} from "@tanstack/react-query";

import {KeyValueOf, State} from "../../domain/types/steoreotype.ts";
import {Course, GradeType} from "../../domain/model/course/Course.ts";
import {Page, Pagination} from "../../domain/filters/Page.ts";
import {CourseService} from "../../services/course/CourseService.ts";
import {useCurrentPeriod} from "../../hooks/queries/useCurrentPeriod.ts";
import {queryKeys} from "../../app/query/queryKeys.ts";
import {Pager} from "../../components/io/input/Pager.tsx";
import {PageHeader} from "../../components/ui/layout/PageHeader.tsx";
import {DataTableCard} from "../../components/ui/data/DataTableCard.tsx";
import {TableState} from "../../components/ui/data/TableState.tsx";
import {TableDetailAction} from "../../components/ui/data/TableDetailAction.tsx";
import {CourseFilter, CourseFilterValues} from "../../domain/filters/course/CourseFilter.tsx";
import {GradeTypePill} from "../../components/io/output/pill/GradeTypePill.tsx";
import {CourseActivePill} from "../../components/io/output/pill/CourseActivePill.tsx";

const courseService = CourseService.instance;
const EMPTY_PAGE: Page<Course> = Pagination.empty<Course>();

export const ListCoursePage = () => {
    const [pagination, setPagination]: State<Pagination> = useState(Pagination.ofSize(10));
    const [filters, setFilters] = useState<KeyValueOf<string>>({active: "true"});
    // undefined: usar el periodo actual; null: sin periodo; número: periodo elegido en el filtro.
    const [chosenPeriodId, setChosenPeriodId] = useState<number | null | undefined>(undefined);
    const currentPeriod = useCurrentPeriod({silent: true});

    const selectedPeriodId: number | null = chosenPeriodId !== undefined ? chosenPeriodId : (currentPeriod.data?.id ?? null);
    const periodResolved: boolean = chosenPeriodId !== undefined || !currentPeriod.isPending || currentPeriod.fetchStatus === "idle";

    const queryFilters: KeyValueOf<string> = useMemo(() => {
        const {periodId: _ignored, ...rest} = filters;
        void _ignored;
        return selectedPeriodId ? {...rest, periodId: String(selectedPeriodId)} : rest;
    }, [filters, selectedPeriodId]);

    const coursesQuery = useQuery({
        queryKey: queryKeys.courses.list({filters: queryFilters, pagination}),
        queryFn: ({signal}) => courseService.withSignal(signal).getAll(queryFilters, pagination),
        enabled: periodResolved,
        placeholderData: keepPreviousData,
    });
    const courses = coursesQuery.data ?? EMPTY_PAGE;

    const handlePageChange = (page: number) => setPagination((prev) => ({...prev, page}));

    const handlePageSizeChange = (size: number) => setPagination((prev) => ({...prev, page: 0, size}));

    const handleUpdateFilter = useCallback((incoming: CourseFilterValues) => {
        const nextFilters: KeyValueOf<string> = {active: String(incoming.active ?? true)};
        if (incoming.periodId) nextFilters.periodId = String(incoming.periodId);
        if (incoming.specializationId) nextFilters.specializationId = incoming.specializationId;
        if (incoming.name) nextFilters.name = incoming.name;
        setChosenPeriodId(incoming.periodId ? Number(incoming.periodId) : null);

        setFilters(nextFilters);
        setPagination((prev) => ({...prev, page: 0}));
    }, []);

    return (
        <div className="space-y-6">
            <PageHeader
                title="Listado de cursos"
                description="Consulta cursos creados por año escolar, estado y área especializada desde una sola vista."
            />

            <DataTableCard
                title="Cursos"
                description="Busca un curso y abre su detalle."
                filters={<CourseFilter onFilter={handleUpdateFilter} selectedPeriodId={selectedPeriodId}/>}
                footer={<Pager onChange={handlePageChange} onPageSizeChange={handlePageSizeChange} page={courses}/>}
            >
                <div className="relative overflow-x-auto">
                    <table className="table-shell" aria-busy={coursesQuery.isPending || undefined}>
                        <caption className="sr-only">Listado de cursos</caption>
                        <thead>
                        <tr>
                            <th scope="col">Curso</th>
                            <th scope="col">Sección</th>
                            <th scope="col">Nivel</th>
                            <th scope="col">Área especializada</th>
                            <th scope="col">Estado</th>
                            <th scope="col"><span className="sr-only">Acciones</span></th>
                        </tr>
                        </thead>
                        <tbody>
                        <TableState colSpan={6}
                                    loading={coursesQuery.isPending}
                                    failed={coursesQuery.isError && !coursesQuery.data}
                                    error={coursesQuery.error}
                                    onRetry={() => void coursesQuery.refetch()}
                                    errorTitle="No se pudieron cargar los cursos"
                                    empty={!coursesQuery.isPending && !coursesQuery.isError && courses.content.length === 0}
                                    emptyTitle="No hay cursos para mostrar"
                                    emptyDescription="Cambia el año escolar o los filtros para ver otros registros."
                                    icon="fa-book"/>

                        {courses.content.map((course) => (
                            <tr key={course.id}>
                                <td><strong>{course.name ?? "Curso"}</strong></td>
                                <td>{course.division ?? "-"}</td>
                                <td><GradeTypePill type={course.type as GradeType}/></td>
                                <td>{course.specialization?.name ?? "Sin área especializada"}</td>
                                <td><CourseActivePill active={course.active}/></td>
                                <td className="text-right">
                                    <TableDetailAction to={`/courses/${course.id}`} state={{course}}
                                                       ariaLabel={`Detalles de ${course.name ?? "Curso"} ${course.division ?? ""}`.trim()}/>
                                </td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>
            </DataTableCard>
        </div>
    );
};
