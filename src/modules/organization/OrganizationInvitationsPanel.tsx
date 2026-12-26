import {useState} from "react";
import {keepPreviousData, useQuery, useQueryClient} from "@tanstack/react-query";
import {queryKeys} from "../../app/query/queryKeys.ts";
import {toast} from "react-toastify";
import {apiErrorDetail} from "../../utils/apiError.ts";
import {Pager} from "../../components/io/input/Pager.tsx";
import {LeftModal} from "../../components/shared/LeftModal.tsx";
import {OrganizationInvitationForm} from "./OrganizationInvitationForm.tsx";
import {EmptyState} from "../../components/ui/feedback/EmptyState.tsx";
import {OrganizationInvitation} from "../../domain/model/organization/Organization.ts";
import {Page, Pagination} from "../../domain/filters/Page.ts";
import {OrganizationAdminService} from "../../services/organization/OrganizationAdminService.ts";
import {useAuthContext} from "../../contexts/AuthContext.tsx";
import {AuthorityKey} from "../../domain/model/user/authorities.ts";
import {queryFallback} from "../../components/ui/feedback/queryFallback.tsx";

const EMPTY_PAGE: Page<OrganizationInvitation> = Pagination.empty<OrganizationInvitation>();

export const OrganizationInvitationsPanel = ({organizationId}: {organizationId: number}) => {
    const {hasAuthority} = useAuthContext();
    const queryClient = useQueryClient();
    const [resending, setResending] = useState<number | null>(null);
    const [page, setPage] = useState(Pagination.first);
    const [showInvite, setShowInvite] = useState(false);
    const invitationsKey = [...queryKeys.organizations.all, organizationId, "invitations"];
    const invitationsQuery = useQuery({
        queryKey: [...invitationsKey, page],
        queryFn: ({signal}) => OrganizationAdminService.instance.withSignal(signal).invitations(organizationId, page),
        placeholderData: keepPreviousData,
        meta: {errorMessage: "No se pudieron cargar las invitaciones."},
    });
    const invitations = invitationsQuery.data ?? EMPTY_PAGE;
    const fallback = queryFallback(invitationsQuery, "No se pudieron cargar las invitaciones", 3);
    const resend = async (invitationId: number) => {
        if (resending !== null) return;
        setResending(invitationId);
        try {
            await OrganizationAdminService.instance.resendInvitation(organizationId, invitationId);
            toast.success("Invitación reenviada.");
            await queryClient.invalidateQueries({queryKey: invitationsKey});
        } catch (error: unknown) {
            toast.error(apiErrorDetail(error, "No se pudo reenviar la invitación."));
        } finally {
            setResending(null);
        }
    };
    return <>
        <div className="surface-card-header"><div><h3 className="text-base font-semibold">Usuarios invitados</h3><p className="text-sm" style={{color: "var(--text-secondary)"}}>Invitaciones pendientes para unirse a esta organización.</p></div>{hasAuthority(AuthorityKey.USER_INVITATION_CREATE) && <button className="btn btn-sm btn-primary" type="button" onClick={() => setShowInvite(true)}><i className="fa fa-paper-plane me-1"/>Invitar usuario</button>}</div>
        <div className="data-table-card-body"><table className="table-shell"><thead><tr><th>Correo</th><th>Rol</th><th>Estado</th><th/></tr></thead><tbody>{fallback && <tr><td colSpan={4}>{fallback}</td></tr>}{!fallback && invitations.content.length === 0 && <tr><td colSpan={4}><EmptyState title="No hay usuarios invitados" description="Las invitaciones pendientes de esta organización aparecerán aquí." icon="fa-paper-plane"/></td></tr>}{invitations.content.map((invitation) => <tr key={invitation.id}><td><strong>{invitation.email}</strong></td><td>{invitation.role?.name ?? "-"}</td><td><span className="billing-pill billing-pill-warning">Pendiente</span></td><td className="text-right">{hasAuthority(AuthorityKey.USER_INVITATION_CREATE) && <button type="button" className="icon-button h-9 w-9" title="Reenviar invitación" aria-label="Reenviar invitación" disabled={resending === invitation.id} onClick={() => void resend(invitation.id!)}><i className={`fa ${resending === invitation.id ? "fa-spinner fa-spin" : "fa-paper-plane"}`}/></button>}</td></tr>)}</tbody></table><Pager onChange={(next) => setPage((current) => ({...current, page: next}))} onPageSizeChange={(size) => setPage((current) => ({...current, page: 0, size}))} page={invitations}/></div>
        <LeftModal title="Invitar usuario" isOpen={showInvite} onClose={() => setShowInvite(false)} className="w-[400px] h-full z-[9999]"><OrganizationInvitationForm organizationId={organizationId} onSaved={() => { setShowInvite(false); void queryClient.invalidateQueries({queryKey: [...queryKeys.organizations.all, organizationId]}); }}/></LeftModal>
    </>;
};
