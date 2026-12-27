import {useMemo, useState} from "react";
import {keepPreviousData, useQuery, useQueryClient} from "@tanstack/react-query";
import {queryKeys} from "../../app/query/queryKeys.ts";
import {Page, Pagination} from "../../domain/filters/Page.ts";
import {Pager} from "../../components/io/input/Pager.tsx";
import {OrganizationAdminService} from "../../services/organization/OrganizationAdminService.ts";
import {DataTableCard} from "../../components/ui/data/DataTableCard.tsx";
import {TableState} from "../../components/ui/data/TableState.tsx";
import {Button} from "../../components/ui/Button.tsx";
import {LeftModal} from "../../components/shared/LeftModal.tsx";
import {OrganizationRoleForm} from "./OrganizationRoleForm.tsx";
import {toast} from "react-toastify";
import {apiErrorDetail} from "../../utils/apiError.ts";
import {useAuthContext} from "../../contexts/AuthContext.tsx";
import {AuthorityKey} from "../../domain/model/user/authorities.ts";
import {AuthoritiesModal} from "../user/role/AuthoritiesModal.tsx";
import {RoleService} from "../../services/user/RoleService.ts";
import {UserRole} from "../../domain/model/user/user.ts";

type OrganizationRole = {id: number; name: string; description?: string};

const EMPTY_ROLES: Page<OrganizationRole> = Pagination.empty<OrganizationRole>();

export const OrganizationRolesPanel = ({organizationId}: {organizationId: number}) => {
    const {hasAuthority} = useAuthContext();
    const queryClient = useQueryClient();
    const [page, setPage] = useState(Pagination.first);
    const [showCreate, setShowCreate] = useState(false);
    const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);
    const [showAuthorities, setShowAuthorities] = useState(false);
    const canAssign = hasAuthority(AuthorityKey.ROLE_ASSIGN_AUTHORITIES);

    const rolesKey = [...queryKeys.organizations.all, organizationId, "roles"];
    const {data: roles = EMPTY_ROLES, isPending, isError, error, refetch} = useQuery({
        queryKey: [...rolesKey, page],
        queryFn: ({signal}) => OrganizationAdminService.instance.withSignal(signal).roles(organizationId, page) as Promise<Page<OrganizationRole>>,
        placeholderData: keepPreviousData,
        meta: {errorMessage: "No se pudieron cargar los roles."},
    });

    const refresh = () => {
        setShowCreate(false);
        void queryClient.invalidateQueries({queryKey: rolesKey});
        void queryClient.invalidateQueries({queryKey: queryKeys.roles.all});
    };
    const assignedAuthorities = useMemo(() => selectedRole?.authorities?.map((item) => item.authority?.id).filter((id): id is number => Boolean(id)) ?? [], [selectedRole]);
    const openAuthorities = async (roleId: number) => {
        try {
            setSelectedRole(await RoleService.instance.getOne(roleId));
            setShowAuthorities(true);
        } catch (error: unknown) {
            toast.error(apiErrorDetail(error, "No se pudo cargar el rol."));
        }
    };

    return (
        <>
            <DataTableCard
                title="Roles"
                description="Roles disponibles para esta organización."
                actions={hasAuthority(AuthorityKey.ROLE_CREATE) && (
                    <Button size="sm" leadingIcon="fa-plus" onClick={() => setShowCreate(true)}>Nuevo rol</Button>
                )}
                footer={<Pager onChange={(next) => setPage((current) => ({...current, page: next}))}
                               onPageSizeChange={(size) => setPage((current) => ({...current, page: 0, size}))}
                               page={roles}/>}
            >
                <table className="table-shell" aria-busy={isPending || undefined}>
                    <caption className="sr-only">Roles de la organización</caption>
                    <thead>
                    <tr>
                        <th scope="col">Rol</th>
                        <th scope="col">Descripción</th>
                        <th scope="col"><span className="sr-only">Acciones</span></th>
                    </tr>
                    </thead>
                    <tbody>
                    <TableState colSpan={3}
                                loading={isPending}
                                failed={isError && roles.content.length === 0}
                                error={error}
                                onRetry={() => void refetch()}
                                errorTitle="No se pudieron cargar los roles"
                                empty={!isPending && !isError && roles.content.length === 0}
                                emptyTitle="No hay roles para esta organización"
                                emptyDescription="Crea un rol para comenzar."
                                icon="fa-user-shield"/>
                    {roles.content.map((role) => (
                        <tr key={role.id}>
                            <td><strong>{role.name}</strong></td>
                            <td><p className="line-clamp-2 min-w-[14rem] max-w-xl whitespace-normal">{role.description || "Sin descripción"}</p></td>
                            <td className="text-right">
                                {canAssign && (
                                    <button type="button" className="table-link whitespace-nowrap" title="Asignar permisos"
                                            aria-label={`Asignar permisos a ${role.name}`} onClick={() => void openAuthorities(role.id)}>
                                        <i className="fa fa-sliders sm:hidden" aria-hidden="true"/>
                                        <span className="max-sm:sr-only">Permisos</span>
                                    </button>
                                )}
                            </td>
                        </tr>
                    ))}
                    </tbody>
                </table>
            </DataTableCard>

            <LeftModal title="Nuevo rol" isOpen={showCreate} onClose={() => setShowCreate(false)} className="w-[min(420px,100vw)] h-full z-[9999]">
                <OrganizationRoleForm organizationId={organizationId} onSaved={refresh} onCancel={() => setShowCreate(false)}/>
            </LeftModal>
            {selectedRole && (
                <AuthoritiesModal open={showAuthorities} onClose={() => setShowAuthorities(false)} roleName={selectedRole.name}
                                  roleId={selectedRole.id} initialAuthorities={assignedAuthorities} onSaved={refresh}/>
            )}
        </>
    );
};
