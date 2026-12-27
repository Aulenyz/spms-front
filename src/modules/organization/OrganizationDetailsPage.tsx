import {useState} from "react";
import {useParams} from "react-router-dom";
import {toast} from "react-toastify";
import {useQuery, useQueryClient} from "@tanstack/react-query";
import {queryKeys} from "../../app/query/queryKeys.ts";
import {Organization} from "../../domain/model/organization/Organization.ts";
import {OrganizationAdminService} from "../../services/organization/OrganizationAdminService.ts";
import {useAuthContext} from "../../contexts/AuthContext.tsx";
import {AuthorityKey} from "../../domain/model/user/authorities.ts";
import {LeftModal} from "../../components/shared/LeftModal.tsx";
import {LoadingContent} from "../../components/io/output/LoadingContent.tsx";
import {EmptyState} from "../../components/ui/feedback/EmptyState.tsx";
import {DetailHeader} from "../../components/ui/detail/DetailHeader.tsx";
import {OptionsMenu} from "../../components/ui/OptionsMenu.tsx";
import {StatusBadge} from "../../components/ui/detail/StatusBadge.tsx";
import {Tabs} from "../../components/ui/Tabs.tsx";
import {ConfirmDialog} from "../../components/overlay/ConfirmDialog.tsx";
import {OrganizationForm} from "./OrganizationForm.tsx";
import {OrganizationUsersPanel} from "./OrganizationUsersPanel.tsx";
import {OrganizationRolesPanel} from "./OrganizationRolesPanel.tsx";
import {OrganizationInvitationsPanel} from "./OrganizationInvitationsPanel.tsx";
import {LoadError} from "../../components/ui/feedback/LoadError.tsx";
import {apiErrorMessage, isNotFound} from "../../utils/apiError.ts";
import {resolveLogo} from "../shared/main/navbarUtils.ts";

const service = OrganizationAdminService.instance;

type SectionKey = "users" | "invitations" | "roles";

const SECTIONS: Array<{ key: SectionKey; label: string; icon: string }> = [
    {key: "users", label: "Usuarios", icon: "fa-users"},
    {key: "invitations", label: "Invitaciones", icon: "fa-paper-plane"},
    {key: "roles", label: "Roles", icon: "fa-user-shield"},
];

export const OrganizationDetailsPage = () => {
    const {id} = useParams<{ id: string }>();
    const {hasAuthority} = useAuthContext();
    const queryClient = useQueryClient();
    const [showEdit, setShowEdit] = useState(false);
    const [section, setSection] = useState<SectionKey>("users");
    const [confirmInactivate, setConfirmInactivate] = useState(false);
    const [togglingStatus, setTogglingStatus] = useState(false);
    const organizationQuery = useQuery({
        queryKey: [...queryKeys.organizations.all, "detail", id],
        queryFn: ({signal}) => service.withSignal(signal).getOne(id) as Promise<Organization>,
        enabled: Boolean(id),
        meta: {errorMessage: "No se pudo cargar la organización."},
    });
    const organization: Organization | null = organizationQuery.data ?? null;
    // Refresca el detalle y los listados de organizaciones.
    const refresh = () => queryClient.invalidateQueries({queryKey: queryKeys.organizations.all});
    const canEdit = hasAuthority(AuthorityKey.ORGANIZATION_EDIT);
    const canChangeStatus = hasAuthority(AuthorityKey.ORGANIZATION_STATUS_UPDATE);

    const changeStatus = async () => {
        if (!organization?.id) return;
        setTogglingStatus(true);
        try {
            await service.updateStatus(organization.id);
            setConfirmInactivate(false);
            toast.success("Estado actualizado con éxito.");
            await refresh();
        } catch (error: unknown) {
            toast.error(apiErrorMessage(error, "No se pudo actualizar el estado."));
        } finally {
            setTogglingStatus(false);
        }
    };

    if (organizationQuery.isPending) return <LoadingContent loading className="py-16"/>;
    if (!organization) return organizationQuery.isError && !isNotFound(organizationQuery.error)
        ? <LoadError title="No se pudo cargar la organización" error={organizationQuery.error} onRetry={() => void organizationQuery.refetch()}/>
        : <EmptyState title="No se encontró la organización" description="Vuelve al listado e intenta nuevamente." icon="fa-building"/>;

    const name = organization.name?.trim() || "Organización";

    return <div className="space-y-4">
        <DetailHeader
            image={resolveLogo(organization.logo)}
            avatar={name}
            title={name}
            subtitle={organization.document ? `Documento ${organization.document}` : undefined}
            badges={<StatusBadge active={organization.active} activeLabel="Activa" inactiveLabel="Inactiva"/>}
            backTo="/organizations"
            backLabel="Volver"
            actions={<OptionsMenu label={`Opciones de ${name}`} items={[
                {label: "Editar organización", icon: "fa-pen", visible: canEdit, onSelect: () => setShowEdit(true)},
                {
                    label: organization.active ? "Inactivar organización" : "Activar organización",
                    icon: organization.active ? "fa-circle-pause" : "fa-circle-check",
                    visible: canChangeStatus,
                    danger: organization.active,
                    onSelect: () => organization.active ? setConfirmInactivate(true) : changeStatus(),
                },
            ]}/>}
        />

        <Tabs value={section} onValueChange={(value) => setSection(value as SectionKey)}>
            <Tabs.List aria-label="Secciones de la organización">
                {SECTIONS.map((item) => (
                    <Tabs.Trigger key={item.key} value={item.key} icon={item.icon}>{item.label}</Tabs.Trigger>
                ))}
            </Tabs.List>

            <Tabs.Content value="users">
                <OrganizationUsersPanel organizationId={organization.id!}/>
            </Tabs.Content>
            <Tabs.Content value="invitations">
                <OrganizationInvitationsPanel organizationId={organization.id!}/>
            </Tabs.Content>
            <Tabs.Content value="roles">
                <OrganizationRolesPanel organizationId={organization.id!}/>
            </Tabs.Content>
        </Tabs>

        <ConfirmDialog title="Inactivar organización" isOpen={confirmInactivate}
                       description={`Sus usuarios dejarán de poder entrar en ${name} hasta que la actives de nuevo.`}
                       confirmLabel="Inactivar" loading={togglingStatus}
                       onConfirm={() => void changeStatus()} onCancel={() => !togglingStatus && setConfirmInactivate(false)}/>

        <LeftModal title="Editar organización" isOpen={showEdit} onClose={() => setShowEdit(false)}
                   className="w-[min(420px,100vw)] h-full z-[9999]">
            <OrganizationForm initial={organization} onCancel={() => setShowEdit(false)} onSaved={() => {
                setShowEdit(false);
                void refresh();
            }}/>
        </LeftModal>
    </div>;
};
