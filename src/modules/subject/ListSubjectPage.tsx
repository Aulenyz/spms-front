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
import {ListState} from "../../components/ui/data/TableState.tsx";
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
    const [pagination, setPagination]: State<Pagination> = useState(Pagination.ofSize(6));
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
                footer={<Pager onChange={handlePageChange} onPageSizeChange={handlePageSizeChange}
                               pageSizeOptions={[3, 6, 9]} page={pagerPage}/>}
            >
                <ListState loading={isPending}
                           failed={isError && subjects.content.length === 0}
                           error={error}
                           onRetry={() => void refetch()}
                           errorTitle="No se pudieron cargar las materias"
                           empty={!isPending && !isError && subjects.content.length === 0}
                           emptyTitle="No hay materias para mostrar"
                           emptyDescription="Prueba otros filtros o crea una nueva materia."
                           icon="fa-book-open"/>
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                    {subjects.content.map((subject) => (
                        <article
                            key={subject.id}
                            className="group relative flex min-h-[230px] flex-col justify-between overflow-visible rounded-[24px] border p-5 transition-all duration-200 hover:-translate-y-1"
                            style={{
                                borderColor: "var(--border-soft)",
                                background: "var(--surface)",
                                boxShadow: "var(--shadow-card)",
                            }}
                        >
                            <div
                                className="absolute left-0 top-0 h-full w-1.5 rounded-l-[24px]"
                                style={{
                                    background: subject.active
                                        ? "linear-gradient(180deg, var(--accent), color-mix(in srgb, var(--accent) 65%, white))"
                                        : "linear-gradient(180deg, color-mix(in srgb, var(--text-tertiary) 80%, white), var(--muted))",
                                }}
                            />

                            <div className="space-y-4">
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <div
                                            className="inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-[11px] font-semibold"
                                            style={{
                                                borderColor: "var(--border-soft)",
                                                background: "var(--surface-muted)",
                                                color: "var(--text-secondary)"
                                            }}>
                                            <i className="fa fa-hashtag text-[10px]"/>
                                            {subject.code ?? "-"}
                                        </div>
                                        <h3 className="mt-3 line-clamp-2 text-base font-semibold"
                                            style={{color: "var(--text-primary)"}}>
                                            {subject.name ?? "-"}
                                        </h3>
                                    </div>

                                    <OptionsMenu label={`Opciones de ${subject.name}`} items={[
                                        {label: "Editar materia", icon: "fa-pen", visible: canEdit, onSelect: () => setEditing(subject)},
                                        {
                                            label: subject.active ? "Inactivar" : "Activar", icon: "fa-toggle-on",
                                            visible: canChangeStatus, danger: subject.active,
                                            onSelect: () => subject.active ? setDeactivating(subject) : changeStatus(subject),
                                        },
                                    ]}/>
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                    <StatusDot tone={subject.active ? "success" : "muted"}>
                                        {subject.active ? "Activa" : "Inactiva"}
                                    </StatusDot>
                                </div>

                                <p className="line-clamp-4 text-sm leading-6"
                                   style={{color: "var(--text-secondary)"}}>
                                    {subject.description ?? "Sin descripción registrada."}
                                </p>

                                {canViewCompetencies && (
                                    <button type="button" className="btn btn-xs" onClick={() => setCompetenciesOf(subject)}
                                            aria-label={`Competencias de ${subject.name}`}>
                                        <i className="fa fa-list-check me-1" aria-hidden="true"/>Competencias
                                    </button>
                                )}
                            </div>
                        </article>
                    ))}
                </div>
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
