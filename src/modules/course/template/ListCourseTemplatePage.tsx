import {useCallback, useState} from "react";
import {keepPreviousData, useQuery, useQueryClient} from "@tanstack/react-query";
import {queryKeys} from "../../../app/query/queryKeys.ts";
import {CourseTemplateService} from "../../../services/course/CourseTemplateService.ts";
import {Page, Pagination} from "../../../domain/filters/Page.ts";
import {CourseTemplate} from "../../../domain/model/course/Course.ts";
import {Pager} from "../../../components/io/input/Pager.tsx";
import {CourseTemplateFilter} from "../../../domain/filters/course/CourseTemplateFilter.tsx";
import {DataTableCard} from "../../../components/ui/data/DataTableCard.tsx";
import {TableState} from "../../../components/ui/data/TableState.tsx";
import {StatusDot} from "../../../components/ui/data/StatusDot.tsx";
import {GradeTypePill} from "../../../components/io/output/pill/GradeTypePill.tsx";
import {PageHeader} from "../../../components/ui/layout/PageHeader.tsx";
import {CourseTemplateBreadcrumb} from "../../breadcrumb/CourseTemplateBreadcrumb.tsx";
import {LeftModal} from "../../../components/shared/LeftModal.tsx";
import {CourseTemplateForm} from "./CourseTemplateForm.tsx";
import {TableDetailAction} from "../../../components/ui/data/TableDetailAction.tsx";

const courseTemplateService: CourseTemplateService = CourseTemplateService.instance;
const EMPTY_PAGE: Page<CourseTemplate> = Pagination.empty<CourseTemplate>();

export const ListCourseTemplatePage = () => {
    const [pagination, setPagination] = useState(Pagination.first);
    const [showCreate, setShowCreate] = useState(false);
    const [filters, setFilters] = useState<Record<string, string>>({
        name: "",
        type: "",
        active: "true",
    });
    const queryClient = useQueryClient();
    const {data: courseTemplates = EMPTY_PAGE, isPending, isError, error, refetch} = useQuery({
        queryKey: queryKeys.courseTemplates.list({filters, pagination}),
        queryFn: ({signal}) => courseTemplateService.withSignal(signal).getAll(filters, pagination),
        placeholderData: keepPreviousData,
    });

    const handlePageChange = (page: number) => {
        setPagination((prev) => ({...prev, page}));
    };

    const handlePageSizeChange = (size: number) => {
        setPagination((prev) => ({...prev, page: 0, size}));
    };

    const handleFilters = useCallback((nextFilters: Record<string, string>) => {
        setFilters(nextFilters);
        setPagination((prev) => ({...prev, page: 0}));
    }, []);

    return (
        <div className="space-y-6">
            <PageHeader
                title="Listado de cursos base"
                description="Define cada curso con sus secciones y materias; con ellos se generan los cursos de cada período."
            />

            <CourseTemplateBreadcrumb onCreate={() => setShowCreate(true)}/>

            <DataTableCard
                title="Cursos base"
                description="Busca un curso base y abre su ficha."
                filters={<CourseTemplateFilter onFilter={handleFilters}/>}
                footer={<Pager onChange={handlePageChange} onPageSizeChange={handlePageSizeChange} page={courseTemplates}/>}
            >
                <table className="table-shell" aria-busy={isPending || undefined}>
                    <caption className="sr-only">Listado de cursos base</caption>
                    <thead>
                    <tr>
                        <th scope="col">Nombre</th>
                        <th scope="col">Tipo</th>
                        <th scope="col">Secciones</th>
                        <th scope="col">Área especializada</th>
                        <th scope="col">Estado</th>
                        <th scope="col"><span className="sr-only">Acciones</span></th>
                    </tr>
                    </thead>
                    <tbody>
                    <TableState colSpan={6}
                                loading={isPending}
                                failed={isError && courseTemplates.content.length === 0}
                                error={error}
                                onRetry={() => void refetch()}
                                errorTitle="No se pudieron cargar los cursos base"
                                empty={!isPending && !isError && courseTemplates.content.length === 0}
                                emptyTitle="No hay cursos base"
                                emptyDescription="Crea un curso base o ajusta los filtros para continuar."
                                icon="fa-layer-group"/>

                    {courseTemplates.content.map((template) => (
                        <tr key={template.id}>
                            <td><strong>{template.name ?? "Curso base"}</strong></td>
                            <td><GradeTypePill type={template.type}/></td>
                            <td>{template.count}</td>
                            <td>{template.specialization?.name ?? "Sin área especializada"}</td>
                            <td>
                                <StatusDot tone={template.active !== false ? "success" : "muted"}>
                                    {template.active !== false ? "Activo" : "Inactivo"}
                                </StatusDot>
                            </td>
                            <td className="text-right">
                                <TableDetailAction to={`/courses/templates/${template.id}`}/>
                            </td>
                        </tr>
                    ))}
                    </tbody>
                </table>
            </DataTableCard>

            <LeftModal
                title="Nuevo curso base"
                isOpen={showCreate}
                onClose={() => setShowCreate(false)}
                className="w-[min(420px,100vw)] h-full z-[9999]"
            >
                <CourseTemplateForm
                    onDone={() => setShowCreate(false)}
                    onSaved={() => void queryClient.invalidateQueries({queryKey: queryKeys.courseTemplates.all})}
                />
            </LeftModal>
        </div>
    );
};
