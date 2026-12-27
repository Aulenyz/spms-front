import {useMemo, useState} from "react";
import {keepPreviousData, useQuery, useQueryClient} from "@tanstack/react-query";
import {queryKeys} from "../../app/query/queryKeys.ts";
import {Page, Pagination} from "../../domain/filters/Page.ts";
import {Pager} from "../../components/io/input/Pager.tsx";
import {OrganizationAdminService} from "../../services/organization/OrganizationAdminService.ts";
import {EmptyState} from "../../components/ui/feedback/EmptyState.tsx";
import {LeftModal} from "../../components/shared/LeftModal.tsx";
import {OrganizationRoleForm} from "./OrganizationRoleForm.tsx";
import {toast} from "react-toastify";
import {apiErrorDetail} from "../../utils/apiError.ts";
import {useAuthContext} from "../../contexts/AuthContext.tsx";
import {AuthorityKey} from "../../domain/model/user/authorities.ts";
import {AuthoritiesModal} from "../user/role/AuthoritiesModal.tsx";
import {RoleService} from "../../services/user/RoleService.ts";
import {UserRole} from "../../domain/model/user/user.ts";
import {queryFallback} from "../../components/ui/feedback/queryFallback.tsx";

type OrganizationRole = {id: number; name: string; description?: string};

const EMPTY_ROLES: Page<OrganizationRole> = Pagination.empty<OrganizationRole>();

export const OrganizationRolesPanel = ({organizationId}: {organizationId: number}) => {
    const {hasAuthority} = useAuthContext();
    const queryClient = useQueryClient();
    const [page, setPage] = useState(Pagination.first);
    const [showCreate, setShowCreate] = useState(false);
    const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);
    const [showAuthorities, setShowAuthorities] = useState(false);

    const rolesKey = [...queryKeys.organizations.all, organizationId, "roles"];
    const rolesQuery = useQuery({
        queryKey: [...rolesKey, page],
        queryFn: ({signal}) => OrganizationAdminService.instance.withSignal(signal).roles(organizationId, page) as Promise<Page<OrganizationRole>>,
        placeholderData: keepPreviousData,
        meta: {errorMessage: "No se pudieron cargar los roles."},
    });
    const roles = rolesQuery.data ?? EMPTY_ROLES;
    const fallback = queryFallback(rolesQuery, "No se pudieron cargar los roles", 3);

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
    
    return <><div className="surface-card-header"><div><h3 className="text-base font-semibold">Roles</h3><p className="text-sm" style={{color: "var(--text-secondary)"}}>Roles disponibles para esta organización.</p></div>{hasAuthority(AuthorityKey.ROLE_CREATE) && <button className="btn btn-sm btn-primary" type="button" onClick={() => setShowCreate(true)}><i className="fa fa-plus me-1"/>Nuevo rol</button>}</div><div className="data-table-card-body"><table className="table-shell"><thead><tr><th>Rol</th><th>Descripción</th><th/></tr></thead><tbody>{fallback && <tr><td colSpan={3}>{fallback}</td></tr>}{!fallback && roles.content.length === 0 && <tr><td colSpan={3}><EmptyState title="No hay roles para esta organización" description="Crea un rol para comenzar." icon="fa-user-shield"/></td></tr>}{roles.content.map((role) => <tr key={role.id}><td><strong>{role.name}</strong></td><td>{role.description || "Sin descripción"}</td><td className="text-right">{hasAuthority(AuthorityKey.ROLE_ASSIGN_AUTHORITIES) && <button type="button" className="icon-button h-9 w-9" title="Asignar permisos" onClick={() => void openAuthorities(role.id)}><i className="fa fa-sliders"/></button>}</td></tr>)}</tbody></table><Pager onChange={(next) => setPage((current) => ({...current, page: next}))} onPageSizeChange={(size) => setPage((current) => ({...current, page: 0, size}))} page={roles}/></div><LeftModal title="Nuevo rol" isOpen={showCreate} onClose={() => setShowCreate(false)} className="w-[400px] h-full z-[9999]"><OrganizationRoleForm organizationId={organizationId} onSaved={refresh}/></LeftModal>{selectedRole && <AuthoritiesModal open={showAuthorities} onClose={() => setShowAuthorities(false)} roleName={selectedRole.name} roleId={selectedRole.id} initialAuthorities={assignedAuthorities} onSaved={refresh}/>}</>;
};
