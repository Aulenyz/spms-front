import {Suspense} from "react";
import {Outlet, useLocation} from "react-router-dom";
import {LoadingContent} from "../../../components/io/output/LoadingContent.tsx";
import {PageHeader} from "../../../components/ui/layout/PageHeader.tsx";
import {SectionTabs} from "../../../components/ui/layout/SectionTabs.tsx";
import {useAuthContext} from "../../../contexts/AuthContext.tsx";
import {AuthorityKey} from "../../../domain/model/user/authorities.ts";

export const UserOptionsPage = () => {
    const location = useLocation();
    const {hasAuthority} = useAuthContext();

    const isUsers = location.pathname === "/users";
    const isRoles = location.pathname === "/users/roles";
    const isAuthorities = location.pathname === "/users/authorities";
    const isInvitations = location.pathname === "/users/invitations";

    return (
        <div className="space-y-6">
            <PageHeader
                title="Gestión de usuarios"
                description="Gestiona cuentas, invitaciones, roles y permisos desde pantallas separadas y ordenadas."
            />
            <SectionTabs tabs={[
                {to: "/users", label: "Usuarios", icon: "fa-users", active: isUsers, authority: AuthorityKey.USERS_VIEW},
                {to: "/users/invitations", label: "Invitaciones", icon: "fa-paper-plane", active: isInvitations, authority: AuthorityKey.USER_INVITATIONS_VIEW},
                {to: "/users/roles", label: "Roles", icon: "fa-user-shield", active: isRoles, authority: AuthorityKey.ROLES_VIEW},
                {to: "/users/authorities", label: "Permisos", icon: "fa-sliders", active: isAuthorities, authority: AuthorityKey.AUTHORITIES_VIEW},
            ].filter((tab) => hasAuthority(tab.authority))}/>
            <Suspense fallback={<LoadingContent loading className="min-h-[30vh]"/>}>
                <Outlet/>
            </Suspense>
        </div>
    );
};
