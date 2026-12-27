import {useCallback, useState} from "react";
import {keepPreviousData, useQuery, useQueryClient} from "@tanstack/react-query";
import {queryKeys} from "../../../app/query/queryKeys.ts";
import {InvitationStatus, UserInvitation} from "../../../domain/model/user/user.ts";
import {Page, Pagination} from "../../../domain/filters/Page.ts";
import {KeyValueOf, State} from "../../../domain/types/steoreotype.ts";
import {Pager} from "../../../components/io/input/Pager.tsx";
import {UserInvitationService} from "../../../services/user/UserInvitationService.ts";
import {UserInvitationFilter} from "../../../domain/filters/user/UserInvitationFilter.tsx";
import {UserInvitationStatusPill} from "../../../components/io/output/pill/UserInvitationStatusPill.tsx";
import {LeftModal} from "../../../components/shared/LeftModal.tsx";
import {UserInvitationForm} from "./create/UserInvitationForm.tsx";
import {DataTableCard} from "../../../components/ui/data/DataTableCard.tsx";
import {EmptyState} from "../../../components/ui/feedback/EmptyState.tsx";
import {Button} from "../../../components/ui/Button.tsx";
import {SkeletonRows} from "../../../components/ui/Skeleton.tsx";
import {InvitationBreadcrumb} from "../../breadcrumb/InvitationBreadcrumb.tsx";
import {InvitationRowActions} from "./InvitationRowActions.tsx";
import {useAuthContext} from "../../../contexts/AuthContext.tsx";
import {AuthorityKey} from "../../../domain/model/user/authorities.ts";
import {formatDate} from "../../../domain/billing/Invoice.ts";

const userInvitationService: UserInvitationService = UserInvitationService.instance;
const EMPTY_PAGE: Page<UserInvitation> = Pagination.empty<UserInvitation>();

export const UserInvitationListPage = () => {
    const [pagination, setPagination]: State<Pagination> = useState(Pagination.first);
    const [filters, setFilters]: State<KeyValueOf<string>> = useState<KeyValueOf<string>>({});
    const [showModal, setShowModal]: State<boolean> = useState(false);

    const queryClient = useQueryClient();
    const {hasAuthority} = useAuthContext();
    const canManage = hasAuthority(AuthorityKey.USER_INVITATION_CREATE);
    const {data: invitations = EMPTY_PAGE, isPending, isError, refetch} = useQuery({
        queryKey: queryKeys.invitations.list({filters, pagination}),
        queryFn: ({signal}) => userInvitationService.withSignal(signal).getAll(filters, pagination),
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
            <InvitationBreadcrumb onInvite={() => setShowModal(true)}/>

            <DataTableCard
                title="Invitaciones"
                description="Consulta invitaciones enviadas, rol asignado y estado de respuesta."
                status={<UserInvitationStatusPill status={filters.status as InvitationStatus}/>}
                filters={<UserInvitationFilter onFilter={handleUpdateFilter}/>}
                footer={<Pager onChange={handlePageChange} onPageSizeChange={handlePageSizeChange} page={invitations}/>}
            >
                <table className="table-shell" aria-busy={isPending || undefined}>
                    <caption className="sr-only">Invitaciones enviadas</caption>
                    <thead>
                    <tr>
                        <th scope="col">Correo</th>
                        <th scope="col">Rol</th>
                        <th scope="col">Estado</th>
                        <th scope="col">Enviado por</th>
                        <th scope="col">Vence</th>
                        <th scope="col"><span className="sr-only">Acciones</span></th>
                    </tr>
                    </thead>
                    <tbody>
                    {isPending && (
                        <tr>
                            <td colSpan={6}><SkeletonRows rows={5} className="p-4"/></td>
                        </tr>
                    )}
                    {isError && invitations.content.length === 0 && (
                        <tr>
                            <td colSpan={6}>
                                <EmptyState
                                    variant="error"
                                    title="No se pudieron cargar las invitaciones"
                                    description="Revisa tu conexión e inténtalo de nuevo."
                                    action={<Button size="sm" variant="secondary" leadingIcon="fa-rotate-right" onClick={() => void refetch()}>Reintentar</Button>}
                                />
                            </td>
                        </tr>
                    )}
                    {!isPending && !isError && invitations.content.length === 0 && (
                        <tr>
                            <td colSpan={6}>
                                <EmptyState
                                    title="No hay invitaciones registradas"
                                    description="Crea una nueva invitación o cambia los filtros para continuar."
                                    icon="fa-paper-plane"
                                />
                            </td>
                        </tr>
                    )}
                    {invitations.content.map((userInvitation: UserInvitation) => (
                        <tr key={userInvitation.id}>
                            <td><strong>{userInvitation.email}</strong></td>
                            <td>{userInvitation.role.name}</td>
                            <td><UserInvitationStatusPill status={userInvitation.status as InvitationStatus} expired={userInvitation.expired}/></td>
                            <td>{userInvitation.createdBy.name}</td>
                            <td>{userInvitation.status === InvitationStatus.PENDING ? formatDate(userInvitation.expiresAt) : "—"}</td>
                            <td className="text-right">
                                {canManage && userInvitation.status === InvitationStatus.PENDING && (
                                    <InvitationRowActions email={userInvitation.email}
                                                          onResend={() => userInvitationService.resend(userInvitation.id!)}
                                                          onCancel={() => userInvitationService.cancel(userInvitation.id!)}
                                                          onDone={() => queryClient.invalidateQueries({queryKey: queryKeys.invitations.all})}/>
                                )}
                            </td>
                        </tr>
                    ))}
                    </tbody>
                </table>
            </DataTableCard>

            <LeftModal
                title="Invitar usuario"
                isOpen={showModal}
                onClose={() => setShowModal(false)}
                className="w-[400px] h-full z-[9999]"
            >
                <UserInvitationForm onSubmit={() => {
                    setShowModal(false);
                    void queryClient.invalidateQueries({queryKey: queryKeys.invitations.all});
                }}/>
            </LeftModal>
        </div>
    );
};
