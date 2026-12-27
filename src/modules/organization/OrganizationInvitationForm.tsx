import {FormEvent, useEffect, useMemo, useState} from "react";
import {toast} from "react-toastify";
import {apiErrorDetail} from "../../utils/apiError.ts";
import {DropdownSelect} from "../../components/io/input/DropdownSelect.tsx";
import {SelectOption} from "../../components/io/output/Select.tsx";
import {OrganizationAdminService} from "../../services/organization/OrganizationAdminService.ts";
import {FormField} from "../../components/forms/FormField.tsx";
import {FormFooter} from "../../components/forms/FormFooter.tsx";
import {FormIntro} from "../../components/forms/FormIntro.tsx";

export const OrganizationInvitationForm = ({organizationId, onSaved, onCancel}: {
    organizationId: number;
    onSaved: () => void;
    onCancel: () => void;
}) => {
    const [email, setEmail] = useState("");
    const [roleId, setRoleId] = useState<number>();
    const [roles, setRoles] = useState<SelectOption[]>([]);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        OrganizationAdminService.instance.roles(organizationId)
            .then((page) => setRoles(page.content.map((role) => ({value: role.id, description: role.name}))))
            .catch(() => toast.error("No se pudieron cargar los roles."));
    }, [organizationId]);

    const canSubmit = useMemo(() => /\S+@\S+\.\S+/.test(email) && Boolean(roleId), [email, roleId]);

    const submit = async () => {
        if (!canSubmit || submitting || !roleId) return;
        setSubmitting(true);
        try {
            await OrganizationAdminService.instance.invite(organizationId, {email: email.trim(), roleId});
            toast.success("Invitación enviada con éxito.");
            onSaved();
        } catch (error: unknown) {
            toast.error(apiErrorDetail(error, "No se pudo enviar la invitación."));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <form noValidate className="flex h-full min-h-0 flex-col" onSubmit={(event: FormEvent) => {
            event.preventDefault();
            void submit();
        }}>
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 pb-4 pt-4">
                <FormIntro icon="fa-paper-plane">
                    Envía una invitación para que el usuario se una a esta organización.
                </FormIntro>

                <FormField label="Correo" required>
                    <input type="email" autoComplete="off" className="input input-sm w-full" placeholder="correo@ejemplo.com"
                           value={email} onChange={(event) => setEmail(event.target.value)}/>
                </FormField>

                <div>
                    <span className="form-label">Rol<span aria-hidden="true">*</span></span>
                    <DropdownSelect text="Seleccionar rol" hasError={false} options={roles} value={roleId}
                                    onSelect={(value) => setRoleId(Number(value))} className="w-full" portal/>
                </div>
            </div>

            <FormFooter onCancel={onCancel} pending={submitting} disabled={!canSubmit}
                        submitLabel="Enviar invitación" icon="fa-paper-plane" pendingLabel="Enviando..."/>
        </form>
    );
};
