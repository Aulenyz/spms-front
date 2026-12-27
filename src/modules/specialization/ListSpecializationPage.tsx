import {useCallback, useState} from "react";
import {toast} from "react-toastify";
import {SPECIALIZATION_FILTER_DEFAULTS} from "../../domain/filters/specification/specializationFilterDefaults.ts";
import {keepPreviousData, useQuery, useQueryClient} from "@tanstack/react-query";
import {queryKeys} from "../../app/query/queryKeys.ts";
import {Page, Pagination} from "../../domain/filters/Page.ts";
import {Specialization} from "../../domain/model/course/Course.ts";
import {Pager} from "../../components/io/input/Pager.tsx";
import {SpecializationService} from "../../services/specialization/SpecializationService.ts";
import {SpecializationFilter} from "../../domain/filters/specification/SpecializationFilter.tsx";
import {LeftModal} from "../../components/shared/LeftModal.tsx";
import {SpecializationForm} from "./create/SpecializationForm.tsx";
import {SpecializationBreadcrumb} from "../breadcrumb/SpecializationBreadcrumb.tsx";
import {PageHeader} from "../../components/ui/layout/PageHeader.tsx";
import {DataTableCard} from "../../components/ui/data/DataTableCard.tsx";
import {TableState} from "../../components/ui/data/TableState.tsx";
import {StatusDot} from "../../components/ui/data/StatusDot.tsx";
import {GradeTypePill} from "../../components/io/output/pill/GradeTypePill.tsx";
import {ConfirmDialog} from "../../components/overlay/ConfirmDialog.tsx";
import {useAuthContext} from "../../contexts/AuthContext.tsx";
import {AuthorityKey} from "../../domain/model/user/authorities.ts";
import {apiErrorMessage} from "../../utils/apiError.ts";

const specializationService = SpecializationService.instance;
const EMPTY_PAGE: Page<Specialization> = Pagination.empty<Specialization>();

export const ListSpecializationPage = () => {
    const {hasAuthority} = useAuthContext();
    const [pagination, setPagination] = useState(Pagination.first);
    const [showModal, setShowModal] = useState(false);
    const [editing, setEditing] = useState<Specialization | null>(null);
    const [deactivating, setDeactivating] = useState<Specialization | null>(null);
    const [togglingId, setTogglingId] = useState<number | null>(null);
    const canEdit = hasAuthority(AuthorityKey.SPECIALIZATION_EDIT);
    const canChangeStatus = hasAuthority(AuthorityKey.SPECIALIZATION_STATUS_UPDATE);
    // Debe coincidir con SPECIALIZATION_FILTER_DEFAULTS: el filtro no emite su valor inicial.
    const [filters, setFilters] = useState<Record<string, string>>(SPECIALIZATION_FILTER_DEFAULTS);
    const queryClient = useQueryClient();
    const {data: specializations = EMPTY_PAGE, isPending, isError, error, refetch} = useQuery({
        queryKey: queryKeys.specializations.list({filters, pagination}),
        queryFn: ({signal}) => specializationService.withSignal(signal).getAll(filters, pagination),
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

    const refresh = () => void queryClient.invalidateQueries({queryKey: queryKeys.specializations.all});

    const changeStatus = (specialization: Specialization) => {
        setTogglingId(specialization.id);
        specializationService.updateStatus(specialization.id)
            .then(() => {
                toast.success("Estado actualizado con éxito.");
                setDeactivating(null);
                refresh();
            })
            .catch((failure) => toast.error(apiErrorMessage(failure, "No se pudo actualizar el estado.")))
            .finally(() => setTogglingId(null));
    };

    const rows = [...specializations.content].sort((a, b) => (a.name ?? "").localeCompare(b.name ?? ""));

    return (
        <div className="space-y-6">
            <PageHeader
                title="Listado de áreas especializadas"
                description="Administra las áreas especializadas disponibles."
            />

            <SpecializationBreadcrumb onCreate={() => setShowModal(true)}/>

            <DataTableCard
                title="Áreas especializadas"
                description="Áreas que ofrece el colegio."
                filters={<SpecializationFilter onFilter={handleFilters}/>}
                footer={<Pager onChange={handlePageChange} onPageSizeChange={handlePageSizeChange} page={specializations}/>}
            >
                <table className="table-shell" aria-busy={isPending || undefined}>
                    <caption className="sr-only">Listado de áreas especializadas</caption>
                    <thead>
                    <tr>
                        <th scope="col">Nombre</th>
                        <th scope="col">Tipo</th>
                        <th scope="col">Descripción</th>
                        <th scope="col">Estado</th>
                        <th scope="col"><span className="sr-only">Acciones</span></th>
                    </tr>
                    </thead>
                    <tbody>
                    <TableState colSpan={5}
                                loading={isPending}
                                failed={isError && rows.length === 0}
                                error={error}
                                onRetry={() => void refetch()}
                                errorTitle="No se pudieron cargar las áreas especializadas"
                                empty={!isPending && !isError && rows.length === 0}
                                emptyTitle="No hay áreas especializadas"
                                emptyDescription="Ajusta los filtros o agrega una nueva área."
                                icon="fa-book-open"/>

                    {rows.map((specialization) => (
                        <tr key={specialization.id}>
                            <td><strong>{specialization.name}</strong></td>
                            <td><GradeTypePill type={specialization.type}/></td>
                            <td>
                                <p className="line-clamp-2 min-w-[14rem] max-w-md whitespace-normal">
                                    {specialization.description || "Sin descripción registrada."}
                                </p>
                            </td>
                            <td>
                                <StatusDot tone={specialization.active ? "success" : "muted"}>
                                    {specialization.active ? "Activa" : "Inactiva"}
                                </StatusDot>
                            </td>
                            <td className="text-right">
                                <div className="flex justify-end gap-1">
                                    {canEdit && (
                                        <button type="button" className="table-link whitespace-nowrap"
                                                aria-label={`Editar ${specialization.name}`}
                                                onClick={() => setEditing(specialization)}>
                                            <i className="fa fa-pen sm:hidden" aria-hidden="true"/>
                                            <span className="max-sm:sr-only">Editar</span>
                                        </button>
                                    )}
                                    {canChangeStatus && (
                                        <button type="button" className="table-link whitespace-nowrap"
                                                aria-label={`${specialization.active ? "Inactivar" : "Activar"} ${specialization.name}`}
                                                disabled={togglingId === specialization.id}
                                                onClick={() => specialization.active
                                                    ? setDeactivating(specialization)
                                                    : changeStatus(specialization)}>
                                            <i className="fa fa-toggle-on sm:hidden" aria-hidden="true"/>
                                            <span className="max-sm:sr-only">{specialization.active ? "Inactivar" : "Activar"}</span>
                                        </button>
                                    )}
                                </div>
                            </td>
                        </tr>
                    ))}
                    </tbody>
                </table>
            </DataTableCard>

            <ConfirmDialog isOpen={deactivating !== null} title={`Inactivar ${deactivating?.name ?? "área"}`}
                           description="Dejará de aparecer al elegir el área de un curso base. Puedes activarla de nuevo."
                           confirmLabel="Inactivar" loading={togglingId !== null}
                           onConfirm={() => deactivating && changeStatus(deactivating)} onCancel={() => setDeactivating(null)}/>

            <LeftModal
                title="Nueva área"
                isOpen={hasAuthority(AuthorityKey.SPECIALIZATION_CREATE) && showModal}
                onClose={() => setShowModal(false)}
                className="w-[min(420px,100vw)] h-full z-[9999]"
            >
                <SpecializationForm onCancel={() => setShowModal(false)} onSubmit={() => {
                    setShowModal(false);
                    refresh();
                }}/>
            </LeftModal>

            <LeftModal
                title="Editar área"
                isOpen={canEdit && editing !== null}
                onClose={() => setEditing(null)}
                className="w-[min(420px,100vw)] h-full z-[9999]"
            >
                {editing && (
                    <SpecializationForm key={editing.id} specialization={editing} onCancel={() => setEditing(null)} onSubmit={() => {
                        setEditing(null);
                        refresh();
                    }}/>
                )}
            </LeftModal>
        </div>
    );
};
