import {useState} from "react";
import {useQuery, useQueryClient} from "@tanstack/react-query";
import {queryKeys} from "../../app/query/queryKeys.ts";
import {toast} from "react-toastify";
import {apiErrorDetail} from "../../utils/apiError.ts";
import {EmptyState} from "../../components/ui/feedback/EmptyState.tsx";
import {OrganizationInvitation} from "../../domain/model/organization/Organization.ts";
import {Page, Pagination} from "../../domain/filters/Page.ts";
import {OrganizationAdminService} from "../../services/organization/OrganizationAdminService.ts";
import {useAuthContext} from "../../contexts/AuthContext.tsx";
import {AuthorityKey} from "../../domain/model/user/authorities.ts";

const EMPTY_PAGE: Page<OrganizationInvitation> = Pagination.empty<OrganizationInvitation>();

export const OrganizationInvitationsPanel = ({organizationId}: {organizationId: number}) => {
    const {hasAuthority} = useAuthContext();
    const queryClient = useQueryClient();
    const [resending, setResending] = useState<number | null>(null);
    const invitationsKey = [...queryKeys.organizations.all, organizationId, "invitations"];
    const {data: invitations = EMPTY_PAGE, isPending} = useQuery({
        queryKey: invitationsKey,
        queryFn: ({signal}) => OrganizationAdminService.instance.withSignal(signal).invitations(organizationId, Pagination.ofSize(100)),
        meta: {errorMessage: "No se pudieron cargar las invitaciones."},
    });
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
    return <div>
        <div className="surface-card-header"><div><h3 className="text-base font-semibold">Usuarios invitados</h3><p className="text-sm" style={{color: "var(--text-secondary)"}}>Invitaciones pendientes para unirse a esta organización.</p></div></div>
        <div className="data-table-card-body"><table className="table-shell"><thead><tr><th>Correo</th><th>Rol</th><th>Estado</th><th/></tr></thead><tbody>{isPending && <tr><td colSpan={4} className="p-5 text-sm">Cargando invitaciones...</td></tr>}{!isPending && invitations.content.length === 0 && <tr><td colSpan={4}><EmptyState title="No hay usuarios invitados" description="Las invitaciones pendientes de esta organización aparecerán aquí." icon="fa-paper-plane"/></td></tr>}{invitations.content.map((invitation) => <tr key={invitation.id}><td><strong>{invitation.email}</strong></td><td>{invitation.role?.name ?? "-"}</td><td><span className="billing-pill billing-pill-warning">Pendiente</span></td><td className="text-right">{hasAuthority(AuthorityKey.USER_INVITATION_CREATE) && <button type="button" className="icon-button h-9 w-9" title="Reenviar invitación" aria-label="Reenviar invitación" disabled={resending === invitation.id} onClick={() => void resend(invitation.id!)}><i className={`fa ${resending === invitation.id ? "fa-spinner fa-spin" : "fa-paper-plane"}`}/></button>}</td></tr>)}</tbody></table></div>
    </div>;
};
