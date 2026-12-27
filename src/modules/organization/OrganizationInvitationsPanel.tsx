import {useState} from "react";
import {keepPreviousData, useQuery, useQueryClient} from "@tanstack/react-query";
import {queryKeys} from "../../app/query/queryKeys.ts";
import {InvitationRowActions} from "../user/invitation/InvitationRowActions.tsx";
import {formatDate} from "../../domain/billing/Invoice.ts";
import {Pager} from "../../components/io/input/Pager.tsx";
import {LeftModal} from "../../components/shared/LeftModal.tsx";
import {OrganizationInvitationForm} from "./OrganizationInvitationForm.tsx";
import {DataTableCard} from "../../components/ui/data/DataTableCard.tsx";
import {TableState} from "../../components/ui/data/TableState.tsx";
import {Button} from "../../components/ui/Button.tsx";
import {UserInvitationStatusPill} from "../../components/io/output/pill/UserInvitationStatusPill.tsx";
import {OrganizationInvitation} from "../../domain/model/organization/Organization.ts";
import {InvitationStatus} from "../../domain/model/user/user.ts";
import {Page, Pagination} from "../../domain/filters/Page.ts";
import {OrganizationAdminService} from "../../services/organization/OrganizationAdminService.ts";
import {useAuthContext} from "../../contexts/AuthContext.tsx";
import {AuthorityKey} from "../../domain/model/user/authorities.ts";

const EMPTY_PAGE: Page<OrganizationInvitation> = Pagination.empty<OrganizationInvitation>();

export const OrganizationInvitationsPanel = ({organizationId}: {organizationId: number}) => {
    const {hasAuthority} = useAuthContext();
    const queryClient = useQueryClient();
    const [page, setPage] = useState(Pagination.first);
    const [showInvite, setShowInvite] = useState(false);
    const canInvite = hasAuthority(AuthorityKey.USER_INVITATION_CREATE);
    const invitationsKey = [...queryKeys.organizations.all, organizationId, "invitations"];
    const {data: invitations = EMPTY_PAGE, isPending, isError, error, refetch} = useQuery({
        queryKey: [...invitationsKey, page],
        queryFn: ({signal}) => OrganizationAdminService.instance.withSignal(signal).invitations(organizationId, page),
        placeholderData: keepPreviousData,
        meta: {errorMessage: "No se pudieron cargar las invitaciones."},
    });

    return (
        <>
            <DataTableCard
                title="Invitaciones"
                description="Invitaciones pendientes para unirse a esta organización."
                actions={canInvite && (
                    <Button size="sm" leadingIcon="fa-paper-plane" onClick={() => setShowInvite(true)}>Invitar usuario</Button>
                )}
                footer={<Pager onChange={(next) => setPage((current) => ({...current, page: next}))}
                               onPageSizeChange={(size) => setPage((current) => ({...current, page: 0, size}))}
                               page={invitations}/>}
            >
                <table className="table-shell" aria-busy={isPending || undefined}>
                    <caption className="sr-only">Invitaciones de la organización</caption>
                    <thead>
                    <tr>
                        <th scope="col">Correo</th>
                        <th scope="col">Rol</th>
                        <th scope="col">Estado</th>
                        <th scope="col"><span className="sr-only">Acciones</span></th>
                    </tr>
                    </thead>
                    <tbody>
                    <TableState colSpan={4}
                                loading={isPending}
                                failed={isError && invitations.content.length === 0}
                                error={error}
                                onRetry={() => void refetch()}
                                errorTitle="No se pudieron cargar las invitaciones"
                                empty={!isPending && !isError && invitations.content.length === 0}
                                emptyTitle="No hay usuarios invitados"
                                emptyDescription="Las invitaciones pendientes de esta organización aparecerán aquí."
                                icon="fa-paper-plane"/>
                    {invitations.content.map((invitation) => (
                        <tr key={invitation.id}>
                            <td><strong>{invitation.email}</strong></td>
                            <td>{invitation.role?.name ?? "-"}</td>
                            <td>
                                <UserInvitationStatusPill status={InvitationStatus.PENDING} expired={invitation.expired}/>
                                {!invitation.expired && invitation.expiresAt && (
                                    <span className="block text-xs text-fg-muted">Vence el {formatDate(invitation.expiresAt)}</span>
                                )}
                            </td>
                            <td className="text-right">
                                {canInvite && (
                                    <InvitationRowActions email={invitation.email}
                                                          onResend={() => OrganizationAdminService.instance.resendInvitation(organizationId, invitation.id!)}
                                                          onCancel={() => OrganizationAdminService.instance.cancelInvitation(organizationId, invitation.id!)}
                                                          onDone={() => queryClient.invalidateQueries({queryKey: invitationsKey})}/>
                                )}
                            </td>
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
