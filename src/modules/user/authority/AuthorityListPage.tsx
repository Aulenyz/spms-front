import {useCallback, useState} from "react";
import {keepPreviousData, useQuery, useQueryClient} from "@tanstack/react-query";
import {queryKeys} from "../../../app/query/queryKeys.ts";
import {UserAuthority} from "../../../domain/model/user/user.ts";
import {Page, Pagination} from "../../../domain/filters/Page.ts";
import {KeyValueOf, State} from "../../../domain/types/steoreotype.ts";
import {Pager} from "../../../components/io/input/Pager.tsx";
import {RoleFilter} from "../../../domain/filters/user/RoleFilter.tsx";
import {AuthorityService} from "../../../services/user/AuthorityService.ts";
import {LeftModal} from "../../../components/shared/LeftModal.tsx";
import {AuthorityForm} from "./create/AuthorityForm.tsx";
import {DataTableCard} from "../../../components/ui/data/DataTableCard.tsx";
import {TableState} from "../../../components/ui/data/TableState.tsx";
import {AuthorityBreadcrumb} from "../../breadcrumb/AuthorityBreadcrumb.tsx";
import {localizeAuthority} from "../../../domain/model/user/authorityLabels.ts";

const authorityService: AuthorityService = AuthorityService.instance;
const EMPTY_PAGE: Page<UserAuthority> = Pagination.empty<UserAuthority>();

export const AuthorityListPage = () => {
    const [pagination, setPagination]: State<Pagination> = useState(Pagination.first);
    const [showModal, setShowModal]: State<boolean> = useState(false);
    const [filters, setFilters]: State<KeyValueOf<string>> = useState<KeyValueOf<string>>({});

    const queryClient = useQueryClient();
    const {data: authorities = EMPTY_PAGE, isPending, isError, error, refetch} = useQuery({
        queryKey: queryKeys.authorities.list({filters, pagination}),
        queryFn: ({signal}) => authorityService.withSignal(signal).getAll(filters, pagination),
        placeholderData: keepPreviousData,
    });

    const handlePageChange = (page: number) => {
        setPagination((prev) => ({...prev, page}));
    };

    const handlePageSizeChange = (size: number) => {
        setPagination((prev) => ({...prev, page: 0, size}));
    };

    const handleUpdateFilter = useCallback((nextFilters: KeyValueOf<string>) => {
        setFilters({...nextFilters});
        setPagination((prev) => ({...prev, page: 0}));
    }, []);

    return (
        <div className="space-y-6">
            <AuthorityBreadcrumb onCreate={() => setShowModal(true)}/>

            <DataTableCard
                title="Permisos"
                description="Códigos de permiso disponibles para las reglas y acciones del sistema."
                filters={<RoleFilter onFilter={handleUpdateFilter}/>}
                footer={<Pager onChange={handlePageChange} onPageSizeChange={handlePageSizeChange} page={authorities}/>}
            >
                <table className="table-shell" aria-busy={isPending || undefined}>
                    <caption className="sr-only">Listado de permisos</caption>
                    <thead>
                    <tr>
                        <th scope="col">Código</th>
                        <th scope="col">Nombre</th>
                        <th scope="col">Descripción</th>
                    </tr>
                    </thead>
                    <tbody>
                    <TableState colSpan={3}
                                loading={isPending}
                                failed={isError && authorities.content.length === 0}
                                error={error}
                                onRetry={() => void refetch()}
                                errorTitle="No se pudieron cargar los permisos"
                                empty={!isPending && !isError && authorities.content.length === 0}
                                emptyTitle="No hay permisos registrados"
                                emptyDescription="Agrega un nuevo permiso o cambia los filtros para continuar."
                                icon="fa-sliders"/>
                    {authorities.content.map(localizeAuthority).map((authority) => (
                        <tr key={authority.id}>
                            <td><strong>{authority.key}</strong></td>
                            <td>{authority.name}</td>
                            <td><p className="line-clamp-2 min-w-[14rem] max-w-xl whitespace-normal">{authority.description}</p></td>
                        </tr>
                    ))}
                    </tbody>
                </table>
            </DataTableCard>

            <LeftModal
                title="Nuevo permiso"
                isOpen={showModal}
                onClose={() => setShowModal(false)}
                className="w-[min(420px,100vw)] h-full z-[9999]"
            >
                <AuthorityForm onCancel={() => setShowModal(false)} onSubmit={() => {
                    setShowModal(false);
                    void queryClient.invalidateQueries({queryKey: queryKeys.authorities.all});
                }}/>
            </LeftModal>
        </div>
    );
};
