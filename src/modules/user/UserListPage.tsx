import {useCallback, useState} from "react";
import {keepPreviousData, useQuery, useQueryClient} from "@tanstack/react-query";
import {queryKeys} from "../../app/query/queryKeys.ts";
import {KeyValueOf, State} from "../../domain/types/steoreotype.ts";
import {UserService} from "../../services/user/UserService.ts";
import {Page, Pagination} from "../../domain/filters/Page.ts";
import {User, UserStatus} from "../../domain/model/user/user.ts";
import {Pager} from "../../components/io/input/Pager.tsx";
import {TableDetailAction} from "../../components/ui/data/TableDetailAction.tsx";
import {StudentGenderPill} from "../../components/io/output/pill/StudentGenderPill.tsx";
import {UserStatusPill} from "../../components/io/output/pill/UserStatusPill.tsx";
import {UserFilter} from "../../domain/filters/user/UserFilter.tsx";
import {LeftModal} from "../../components/shared/LeftModal.tsx";
import {UserInvitationForm} from "./invitation/create/UserInvitationForm.tsx";
import {DataTableCard} from "../../components/ui/data/DataTableCard.tsx";
import {TableState} from "../../components/ui/data/TableState.tsx";
import {UserBreadcrumb} from "../breadcrumb/UserBreadcrumb.tsx";

const userService: UserService = UserService.instance;
const EMPTY_PAGE: Page<User> = Pagination.empty<User>();

export const UserListPage = () => {
    const [pagination, setPagination]: State<Pagination> = useState(Pagination.first);
    const [showInvitationModal, setShowInvitationModal]: State<boolean> = useState(false);
    const [filters, setFilters]: State<KeyValueOf<string>> = useState<KeyValueOf<string>>({
        status: "ACTIVE",
    });

    const queryClient = useQueryClient();
    const {data: users = EMPTY_PAGE, isPending, isError, error, refetch} = useQuery({
        queryKey: queryKeys.users.list({filters, pagination}),
        queryFn: ({signal}) => userService.withSignal(signal).getAll(filters, pagination),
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
            <UserBreadcrumb onInvite={() => setShowInvitationModal(true)}/>

            <DataTableCard
                title="Usuarios"
                description="Consulta cuentas activas, rol asignado y estado de acceso."
                status={<UserStatusPill status={filters.status as UserStatus | undefined}/>}
                filters={<UserFilter onFilter={handleUpdateFilter}/>}
                footer={<Pager onChange={handlePageChange} onPageSizeChange={handlePageSizeChange} page={users}/>}
            >
                <table className="table-shell" aria-busy={isPending || undefined}>
                    <caption className="sr-only">Listado de usuarios</caption>
                    <thead>
                    <tr>
                        <th scope="col">Nombre</th>
                        <th scope="col">Documento</th>
                        <th scope="col">Rol</th>
                        <th scope="col">Género</th>
                        <th scope="col">Estado</th>
                        <th scope="col"><span className="sr-only">Acciones</span></th>
                    </tr>
                    </thead>
                    <tbody>
                    <TableState colSpan={6}
                                loading={isPending}
                                failed={isError && users.content.length === 0}
                                error={error}
                                onRetry={() => void refetch()}
                                errorTitle="No se pudieron cargar los usuarios"
                                empty={!isPending && !isError && users.content.length === 0}
                                emptyTitle="No hay usuarios para mostrar"
                                emptyDescription="Prueba otros filtros o invita un usuario."
                                icon="fa-users"/>

                    {users.content.map((user: User) => (
                        <tr key={user.id}>
                            <td><strong>{user.info.firstname} {user.info.lastname}</strong></td>
                            <td>{user.document}</td>
                            <td>{user.role.name.charAt(0).toUpperCase() + user.role.name.slice(1).toLowerCase()}</td>
                            <td><StudentGenderPill gender={user.info.gender}/></td>
                            <td><UserStatusPill status={user.status}/></td>
                            <td className="text-right">
                                <TableDetailAction to={`/users/${user.id}`}/>
                            </td>
                        </tr>
                    ))}
                    </tbody>
                </table>
            </DataTableCard>

            <LeftModal
                title="Invitar usuario"
                isOpen={showInvitationModal}
                onClose={() => setShowInvitationModal(false)}
                className="w-[min(420px,100vw)] h-full z-[9999]"
            >
                <UserInvitationForm onCancel={() => setShowInvitationModal(false)} onSubmit={() => {
                    setShowInvitationModal(false);
                    void queryClient.invalidateQueries({queryKey: queryKeys.invitations.all});
                }}/>
            </LeftModal>
        </div>
    );
};
