import {useCallback, useState} from "react";
import {keepPreviousData, useQuery, useQueryClient} from "@tanstack/react-query";
import {queryKeys} from "../../app/query/queryKeys.ts";

import {KeyValueOf, State} from "../../domain/types/steoreotype.ts";
import {Page, Pagination} from "../../domain/filters/Page.ts";
import {Guardian} from "../../domain/student/Guardian.ts";
import {GuardianService} from "../../services/student/guardian/GuardianService.ts";
import {Pager} from "../../components/io/input/Pager.tsx";
import {PageHeader} from "../../components/ui/layout/PageHeader.tsx";
import {PageToolbar} from "../../components/ui/data/PageToolbar.tsx";
import {DataTableCard} from "../../components/ui/data/DataTableCard.tsx";
import {TableState} from "../../components/ui/data/TableState.tsx";
import {TableDetailAction} from "../../components/ui/data/TableDetailAction.tsx";
import {InfoList} from "../../components/ui/detail/InfoList.tsx";
import {GuardianFilter} from "../../domain/filters/student/GuardianFilter.tsx";
import {useAuthContext} from "../../contexts/AuthContext.tsx";
import {AuthorityKey} from "../../domain/model/user/authorities.ts";
import {Button} from "../../components/ui/Button.tsx";
import {LeftModal} from "../../components/shared/LeftModal.tsx";
import {GuardianForm} from "../student/guardians/GuardianForm.tsx";

const guardianService = GuardianService.instance;
const EMPTY_PAGE: Page<Guardian> = Pagination.empty<Guardian>();

export const ListGuardianPage = () => {
    const [pagination, setPagination]: State<Pagination> = useState(Pagination.first);
    const [filters, setFilters] = useState<KeyValueOf<string>>({});

    const guardiansQuery = useQuery({
        queryKey: queryKeys.guardians.list({filters, pagination}),
        queryFn: ({signal}) => guardianService.withSignal(signal).getAll(filters, pagination),
        placeholderData: keepPreviousData,
    });
    const guardians = guardiansQuery.data ?? EMPTY_PAGE;

    const {hasAuthority} = useAuthContext();
    const canViewDetails = hasAuthority(AuthorityKey.GUARDIAN_DETAILS_VIEW);
    const queryClient = useQueryClient();
    const [adding, setAdding] = useState(false);
    const [selected, setSelected] = useState<Guardian | null>(null);
    const columns = canViewDetails ? 6 : 5;

    const handlePageChange = (page: number) => setPagination((prev) => ({...prev, page}));

    const handlePageSizeChange = (size: number) => setPagination((prev) => ({...prev, page: 0, size}));

    const handleUpdateFilter = useCallback((incoming: KeyValueOf<string>) => {
        const next = {...incoming};
        if (!incoming.document) delete next.document;
        if (!incoming.firstname) delete next.firstname;
        if (!incoming.lastname) delete next.lastname;
        setFilters(next);
        setPagination((prev) => ({...prev, page: 0}));
    }, []);

    return (
        <div className="space-y-6">
            <PageHeader
                title="Listado de representantes"
                description="Consulta los representantes registrados y sus datos de contacto."
            />

            {hasAuthority(AuthorityKey.GUARDIAN_CREATE) && (
                <PageToolbar>
                    <Button size="sm" leadingIcon="fa-user-plus" onClick={() => setAdding(true)}>Nuevo representante</Button>
                </PageToolbar>
            )}

            <DataTableCard
                title="Representantes"
                description="Busca por cédula, nombre o apellido."
                filters={<GuardianFilter onFilter={handleUpdateFilter}/>}
                footer={<Pager onChange={handlePageChange} onPageSizeChange={handlePageSizeChange} page={guardians}/>}
            >
                <div className="relative overflow-x-auto">
                    <table className="table-shell" aria-busy={guardiansQuery.isPending || undefined}>
                        <caption className="sr-only">Listado de representantes</caption>
                        <thead>
                        <tr>
                            <th scope="col">Cédula</th>
                            <th scope="col">Nombre</th>
                            <th scope="col">Apellido</th>
                            <th scope="col">Teléfono</th>
                            <th scope="col">Correo</th>
                            {canViewDetails && <th scope="col"><span className="sr-only">Acciones</span></th>}
                        </tr>
                        </thead>
                        <tbody>
                        <TableState colSpan={columns}
                                    loading={guardiansQuery.isPending}
                                    failed={guardiansQuery.isError && !guardiansQuery.data}
                                    error={guardiansQuery.error}
                                    onRetry={() => void guardiansQuery.refetch()}
                                    errorTitle="No se pudieron cargar los representantes"
                                    empty={!guardiansQuery.isPending && !guardiansQuery.isError && guardians.content.length === 0}
                                    emptyTitle="No hay representantes para mostrar"
                                    icon="fa-people-roof"/>

                        {guardians.content.map((guardian) => (
                            <tr key={guardian.id}>
                                <td className="whitespace-nowrap"><strong>{guardian.document ?? "-"}</strong></td>
                                <td>{guardian.firstname ?? "-"}</td>
                                <td>{guardian.lastname ?? "-"}</td>
                                <td className="whitespace-nowrap">{guardian.phone ?? "-"}</td>
                                <td className="max-w-[240px] truncate">{guardian.email ?? "-"}</td>
                                {canViewDetails && (
                                    <td className="text-right">
                                        <TableDetailAction onClick={() => setSelected(guardian)}
                                                           ariaLabel={`Detalles de ${guardian.firstname} ${guardian.lastname}`}/>
                                    </td>
                                )}
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>
            </DataTableCard>

            <LeftModal title="Nuevo representante" isOpen={adding} className="h-full w-[min(420px,100vw)]" onClose={() => setAdding(false)}>
                <GuardianForm panel onCancel={() => setAdding(false)} onSaved={() => {
                    setAdding(false);
                    void queryClient.invalidateQueries({queryKey: queryKeys.guardians.all});
                }}/>
            </LeftModal>

            <LeftModal title="Detalles del representante" isOpen={selected !== null} className="h-full w-[min(420px,100vw)]"
                       onClose={() => setSelected(null)}>
                {selected && (
                    <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4 pt-4">
                        <InfoList columns={1} items={[
                            {label: "Cédula", value: selected.document},
                            {label: "Nombre", value: selected.firstname},
                            {label: "Apellido", value: selected.lastname},
                            {label: "Teléfono", value: selected.phone},
                            {label: "Correo", value: selected.email},
                            {label: "Dirección", value: selected.address},
                        ]}/>
                    </div>
                )}
            </LeftModal>
        </div>
    );
};
