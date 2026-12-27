import {useState} from "react";
import {DEFAULT_AVATAR, showDefaultAvatar} from "../../assets/images/defaultAvatar.ts";
import {keepPreviousData, useQuery, useQueryClient} from "@tanstack/react-query";
import {queryKeys} from "../../app/query/queryKeys.ts";
import {Page, Pagination} from "../../domain/filters/Page.ts";
import {OrganizationUser} from "../../domain/model/organization/Organization.ts";
import {UserStatus} from "../../domain/model/user/user.ts";
import {OrganizationAdminService} from "../../services/organization/OrganizationAdminService.ts";
import {Pager} from "../../components/io/input/Pager.tsx";
import {DataTableCard} from "../../components/ui/data/DataTableCard.tsx";
import {TableState} from "../../components/ui/data/TableState.tsx";
import {UserStatusPill} from "../../components/io/output/pill/UserStatusPill.tsx";
import {Button} from "../../components/ui/Button.tsx";
import {LeftModal} from "../../components/shared/LeftModal.tsx";
import {OrganizationInvitationForm} from "./OrganizationInvitationForm.tsx";
import {useAuthContext} from "../../contexts/AuthContext.tsx";
import {AuthorityKey} from "../../domain/model/user/authorities.ts";

const EMPTY_PAGE: Page<OrganizationUser> = Pagination.empty<OrganizationUser>();

export const OrganizationUsersPanel = ({organizationId}: {organizationId: number}) => {
    const {hasAuthority} = useAuthContext();
    const [page, setPage] = useState(Pagination.first);
    const queryClient = useQueryClient();
    const [showInvite, setShowInvite] = useState(false);
    const {data: users = EMPTY_PAGE, isPending, isError, error, refetch} = useQuery({
        queryKey: [...queryKeys.organizations.all, organizationId, "users", page],
        queryFn: ({signal}) => OrganizationAdminService.instance.withSignal(signal).users(organizationId, page),
        placeholderData: keepPreviousData,
        meta: {errorMessage: "No se pudieron cargar los usuarios de la organización."},
    });

    return (
        <>
            <DataTableCard
                title="Usuarios"
                description="Usuarios asociados a esta organización."
                actions={hasAuthority(AuthorityKey.USER_INVITATION_CREATE) && (
                    <Button size="sm" leadingIcon="fa-paper-plane" onClick={() => setShowInvite(true)}>Invitar usuario</Button>
                )}
                footer={<Pager onChange={(next) => setPage((current) => ({...current, page: next}))}
                               onPageSizeChange={(size) => setPage((current) => ({...current, page: 0, size}))}
                               page={users}/>}
            >
                <table className="table-shell" aria-busy={isPending || undefined}>
                    <caption className="sr-only">Usuarios de la organización</caption>
                    <thead>
                    <tr>
                        <th scope="col">Usuario</th>
                        <th scope="col">Correo</th>
                        <th scope="col">Rol</th>
                        <th scope="col">Estado</th>
                    </tr>
                    </thead>
                    <tbody>
                    <TableState colSpan={4}
                                loading={isPending}
                                failed={isError && users.content.length === 0}
                                error={error}
                                onRetry={() => void refetch()}
                                errorTitle="No se pudieron cargar los usuarios"
                                empty={!isPending && !isError && users.content.length === 0}
                                emptyTitle="No hay usuarios en esta organización"
                                emptyDescription="Envía una invitación para agregar el primero."
                                icon="fa-users"/>
                    {users.content.map((user) => (
                        <tr key={user.id}>
                            <td>
                                <div className="flex items-center gap-2">
                                    <img src={user.image || DEFAULT_AVATAR} className="h-8 w-8 shrink-0 rounded-full object-cover" alt="" onError={showDefaultAvatar}/>
                                    <strong>{user.name || user.username}</strong>
                                </div>
                            </td>
                            <td>{user.email}</td>
                            <td>{user.role?.name ?? "-"}</td>
                            <td><UserStatusPill status={user.status as UserStatus}/></td>
                        </tr>
                    ))}
                    </tbody>
                </table>
            </DataTableCard>

            <LeftModal title="Invitar usuario" isOpen={showInvite} onClose={() => setShowInvite(false)} className="w-[min(420px,100vw)] h-full z-[9999]">
                <OrganizationInvitationForm organizationId={organizationId} onCancel={() => setShowInvite(false)} onSaved={() => {
                    setShowInvite(false);
                    void queryClient.invalidateQueries({queryKey: [...queryKeys.organizations.all, organizationId]});
                }}/>
            </LeftModal>
        </>
    );
};
