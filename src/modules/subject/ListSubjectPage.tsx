import {Suspense, useCallback, useState} from "react";
import {lazyPage} from "../../app/routing/lazyPage.ts";
import {keepPreviousData, useQuery, useQueryClient} from "@tanstack/react-query";
import {queryKeys} from "../../app/query/queryKeys.ts";
import {toast} from "react-toastify";

import {Page, Pagination} from "../../domain/filters/Page.ts";
import {State} from "../../domain/types/steoreotype.ts";
import {Subject} from "../../domain/model/course/Subject.ts";
import {SubjectService} from "../../services/course/SubjectService.ts";
import {Pager} from "../../components/io/input/Pager.tsx";
import {PageHeader} from "../../components/ui/layout/PageHeader.tsx";
import {DataTableCard} from "../../components/ui/data/DataTableCard.tsx";
import {TableState} from "../../components/ui/data/TableState.tsx";
import {StatusDot} from "../../components/ui/data/StatusDot.tsx";
import {OptionsMenu} from "../../components/ui/OptionsMenu.tsx";
import {SubjectFilter} from "../../domain/filters/course/SubjectFilter.tsx";
import {SubjectBreadcrumb} from "../breadcrumb/SubjectBreadcrumb.tsx";
import {LeftModal} from "../../components/shared/LeftModal.tsx";
import {ConfirmDialog} from "../../components/overlay/ConfirmDialog.tsx";
import {SubjectForm} from "./SubjectForm.tsx";
import {useAuthContext} from "../../contexts/AuthContext.tsx";
import {AuthorityKey} from "../../domain/model/user/authorities.ts";
import {apiErrorMessage} from "../../utils/apiError.ts";

const SubjectCompetenciesModal = lazyPage(() => import("./SubjectCompetenciesModal.tsx"), "SubjectCompetenciesModal");
const subjectService = SubjectService.instance;
const EMPTY_PAGE: Page<Subject> = Pagination.empty<Subject>();

export const ListSubjectPage = () => {
    const {hasAuthority} = useAuthContext();
    const [pagination, setPagination]: State<Pagination> = useState(Pagination.first);
    const [filters, setFilters] = useState<Record<string, string>>({term: "", active: "true"});
    const [showCreate, setShowCreate] = useState(false);
    const [editing, setEditing] = useState<Subject | null>(null);
    const [competenciesOf, setCompetenciesOf] = useState<Subject | null>(null);
    const [togglingId, setTogglingId] = useState<number | null>(null);
    const [deactivating, setDeactivating] = useState<Subject | null>(null);

    const queryClient = useQueryClient();
    const {data: subjects = EMPTY_PAGE, isPending, isError, error, refetch} = useQuery({
        queryKey: queryKeys.subjects.list({filters, pagination}),
        queryFn: ({signal}) => {
            const active = filters.active === "" ? undefined : filters.active === "true";
            return subjectService.withSignal(signal).search({term: filters.term ?? "", active}, pagination);
        },
        placeholderData: keepPreviousData,
    });

    const canEdit = hasAuthority(AuthorityKey.SUBJECT_EDIT);
    const canChangeStatus = hasAuthority(AuthorityKey.SUBJECT_STATUS_UPDATE);
    const canViewCompetencies = hasAuthority(AuthorityKey.ACADEMIC_CONFIGURATION_VIEW);

    const handlePageChange = (page: number) => setPagination((prev) => ({...prev, page}));

    const handlePageSizeChange = (size: number) => setPagination((prev) => ({...prev, page: 0, size}));

    const handleFilters = useCallback((next: Record<string, string>) => {
        setFilters({...next});
        setPagination((prev) => ({...prev, page: 0}));
    }, []);

    const refresh = () => void queryClient.invalidateQueries({queryKey: queryKeys.subjects.all});

    const changeStatus = (subject: Subject) => {
        setTogglingId(subject.id);
        return subjectService
            .updateStatus(subject.id)
            .then(() => {
                toast.success("Estado actualizado con éxito.");
                setDeactivating(null);
                refresh();
            })
            .catch((failure) => toast.error(apiErrorMessage(failure, "No se pudo actualizar el estado.")))
            .finally(() => setTogglingId(null));
    };

    const pagerPage: Page<Subject> = {
        ...subjects,
        page: {
            size: pagination.size,
            number: pagination.page,
            totalElements: subjects.page?.totalElements ?? subjects.content.length,
            totalPages: subjects.page?.totalPages
                ?? Math.max(1, Math.ceil((subjects.page?.totalElements ?? subjects.content.length) / pagination.size)),
        },
    };

    return (
        <div className="space-y-6">
            <PageHeader
                title="Listado de materias"
                description="Consulta materias por nombre, código o descripción y controla su estado."
            />

            <SubjectBreadcrumb onCreate={() => setShowCreate(true)}/>

            <DataTableCard
                title="Materias"
                description="Materias del colegio y las competencias con las que se califican."
                filters={<SubjectFilter onFilter={handleFilters}/>}
                footer={<Pager onChange={handlePageChange} onPageSizeChange={handlePageSizeChange} page={pagerPage}/>}
            >
                <table className="table-shell" aria-busy={isPending || undefined}>
                    <caption className="sr-only">Listado de materias</caption>
                    <thead>
                    <tr>
                        <th scope="col">Nombre</th>
                        <th scope="col">Código</th>
                        <th scope="col">Descripción</th>
                        <th scope="col">Estado</th>
                        <th scope="col"><span className="sr-only">Acciones</span></th>
                    </tr>
                    </thead>
                    <tbody>
                    <TableState colSpan={5}
                                loading={isPending}
                                failed={isError && subjects.content.length === 0}
                                error={error}
                                onRetry={() => void refetch()}
                                errorTitle="No se pudieron cargar las materias"
                                empty={!isPending && !isError && subjects.content.length === 0}
                                emptyTitle="No hay materias para mostrar"
                                emptyDescription="Prueba otros filtros o crea una nueva materia."
                                icon="fa-book-open"/>

                    {subjects.content.map((subject) => (
                        <tr key={subject.id}>
                            <td><strong>{subject.name ?? "-"}</strong></td>
                            <td>{subject.code ?? "-"}</td>
                            <td>
                                <p className="line-clamp-2 min-w-[14rem] max-w-md whitespace-normal">
                                    {subject.description || "Sin descripción registrada."}
                                </p>
                            </td>
                            <td>
                                <StatusDot tone={subject.active ? "success" : "muted"}>
                                    {subject.active ? "Activa" : "Inactiva"}
                                </StatusDot>
                            </td>
                            {/* Como las demás acciones de fila, el menú queda fijo a la derecha cuando la tabla se desplaza. */}
                            <td>
                                <div className="flex justify-end">
                                    <OptionsMenu label={`Opciones de ${subject.name}`} items={[
                                        {
                                            label: "Competencias", icon: "fa-list-check", visible: canViewCompetencies,
                                            onSelect: () => setCompetenciesOf(subject),
                                        },
                                        {label: "Editar materia", icon: "fa-pen", visible: canEdit, onSelect: () => setEditing(subject)},
                                        {
                                            label: subject.active ? "Inactivar" : "Activar", icon: "fa-toggle-on",
                                            visible: canChangeStatus, danger: subject.active,
                                            onSelect: () => subject.active ? setDeactivating(subject) : changeStatus(subject),
                                        },
                                    ]}/>
                                </div>
                            </td>
                        </tr>
                    ))}
                    </tbody>
                </table>
            </DataTableCard>

            {competenciesOf && (
                <Suspense fallback={null}>
                    <SubjectCompetenciesModal subject={competenciesOf} onClose={() => setCompetenciesOf(null)}/>
                </Suspense>
            )}
            <ConfirmDialog isOpen={deactivating !== null} title={`Inactivar ${deactivating?.name ?? "materia"}`}
                           description="Dejará de estar disponible para nuevas asignaciones. Puedes activarla de nuevo."
                           confirmLabel="Inactivar" loading={togglingId !== null}
                           onConfirm={() => deactivating && void changeStatus(deactivating)} onCancel={() => setDeactivating(null)}/>

            <LeftModal
                title="Nueva materia"
                isOpen={showCreate}
                onClose={() => setShowCreate(false)}
                className="w-[min(420px,100vw)] h-full z-[9999]"
            >
                <SubjectForm
                    onDone={() => setShowCreate(false)}
                    onSaved={refresh}
                />
            </LeftModal>

            <LeftModal
                title="Editar materia"
                isOpen={canEdit && Boolean(editing)}
                onClose={() => setEditing(null)}
                className="w-[min(420px,100vw)] h-full z-[9999]"
            >
                <SubjectForm
                    initial={editing}
                    onDone={() => setEditing(null)}
                    onSaved={refresh}
                />
            </LeftModal>
        </div>
    );
};
