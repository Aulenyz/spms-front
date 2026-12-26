import {useCallback, useState} from "react";
import {keepPreviousData, useQuery, useQueryClient} from "@tanstack/react-query";
import {queryKeys} from "../../app/query/queryKeys.ts";

import {KeyValueOf, State} from "../../domain/types/steoreotype.ts";
import {Page, Pagination} from "../../domain/filters/Page.ts";
import {Guardian} from "../../domain/student/Guardian.ts";
import {GuardianService} from "../../services/student/guardian/GuardianService.ts";
import {Pager} from "../../components/io/input/Pager.tsx";
import {PageHeader} from "../../components/ui/layout/PageHeader.tsx";
import {DataTableCard} from "../../components/ui/data/DataTableCard.tsx";
import {EmptyState} from "../../components/ui/feedback/EmptyState.tsx";
import {GuardianFilter} from "../../domain/filters/student/GuardianFilter.tsx";
import {queryFallback} from "../../components/ui/feedback/queryFallback.tsx";
import {useAuthContext} from "../../contexts/AuthContext.tsx";
import {AuthorityKey} from "../../domain/model/user/authorities.ts";
import {Button} from "../../components/ui/Button.tsx";
import {CenterModal} from "../../components/shared/CenterModal.tsx";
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
    const fallback = queryFallback(guardiansQuery, "No se pudieron cargar los representantes");

    const {hasAuthority} = useAuthContext();
    const queryClient = useQueryClient();
    const [adding, setAdding] = useState(false);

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
                title="Representantes"
                description="Consulta representantes registrados por documento, nombre o apellido desde una sola vista."
            />

            <DataTableCard
                title="Listado de representantes"
                actions={hasAuthority(AuthorityKey.GUARDIAN_CREATE) && (
                    <Button size="sm" leadingIcon="fa-user-plus" onClick={() => setAdding(true)}>Nuevo representante</Button>
                )}
                description="Filtra por documento, nombre o apellido para localizar rapidamente un representante."
                filters={<GuardianFilter onFilter={handleUpdateFilter}/>}
                footer={<Pager onChange={handlePageChange} onPageSizeChange={handlePageSizeChange} page={guardians}/>}
            >
                <table className="table-shell">
                    <thead>
                    <tr>
                        <th scope="col">Documento</th>
                        <th scope="col">Nombre</th>
                        <th scope="col">Apellido</th>
                        <th scope="col">Teléfono</th>
                        <th scope="col">Correo</th>
                    </tr>
                    </thead>
                    <tbody>
                    {fallback && <tr><td colSpan={5}>{fallback}</td></tr>}
                    {!fallback && guardians.content.length === 0 && (
                        <tr>
                            <td colSpan={5}>
                                <EmptyState
                                    title="No hay representantes para mostrar"
                                    description="Prueba otros filtros para ver mas resultados."
                                    icon="fa-people-roof"
                                />
                            </td>
                        </tr>
                    )}

                    {guardians.content.map((guardian) => (
                        <tr key={guardian.id}>
                            <td><strong>{guardian.document ?? "-"}</strong></td>
                            <td>{guardian.firstname ?? "-"}</td>
                            <td>{guardian.lastname ?? "-"}</td>
                            <td>{guardian.phone ?? "-"}</td>
                            <td className="truncate max-w-[240px]">{guardian.email ?? "-"}</td>
                        </tr>
                    ))}
                    </tbody>
                </table>
            </DataTableCard>

            <CenterModal title="Nuevo representante" isOpen={adding} className="max-w-2xl" onClose={() => setAdding(false)}>
                <GuardianForm onCancel={() => setAdding(false)} onSaved={() => {
                    setAdding(false);
                    void queryClient.invalidateQueries({queryKey: queryKeys.guardians.all});
                }}/>
            </CenterModal>
        </div>
    );
};
