import {useEffect, useState} from "react";
import {toast} from "react-toastify";

import {UserInvitationFormValues, UserRole} from "../../../../domain/model/user/user.ts";
import {Pagination} from "../../../../domain/filters/Page.ts";
import {SelectOption} from "../../../../components/io/output/Select.tsx";
import {SearchSelect} from "../../../../components/io/input/SearchSelect.tsx";
import {RoleService} from "../../../../services/user/RoleService.ts";
import {UserInvitationService} from "../../../../services/user/UserInvitationService.ts";
import {FormField} from "../../../../components/forms/FormField.tsx";
import {FormFooter} from "../../../../components/forms/FormFooter.tsx";
import {FormIntro} from "../../../../components/forms/FormIntro.tsx";
import {apiErrorDetail} from "../../../../utils/apiError.ts";

const roleService = RoleService.instance;
const userInvitationService = UserInvitationService.instance;

export const UserInvitationForm = ({onSubmit, onCancel}: { onSubmit?: () => void; onCancel: () => void }) => {
    const [submitting, setSubmitting] = useState(false);
    const [roleOptions, setRoleOptions] = useState<SelectOption[]>([]);
    const [errors, setErrors] = useState<Partial<Record<keyof UserInvitationFormValues, string>>>({});
    const [values, setValues] = useState<UserInvitationFormValues>({
        email: "",
        roleId: 0,
    });

    const loadRoles = (term: string = "") => {
        roleService.search({term}, Pagination.ofSize(20)).then((page) => {
            setRoleOptions(
                page.content.map((role: UserRole) => ({
                    value: role.id,
                    description: role.name,
                }))
            );
        }, () => toast.error("No se pudieron cargar los roles."));
    };

    useEffect(() => {
        loadRoles();
    }, []);

    const setField = (key: keyof UserInvitationFormValues, value: string | number) => {
        setValues((prev) => ({...prev, [key]: value}));
        setErrors((prev) => ({...prev, [key]: undefined}));
    };

    const validateLocal = () => {
        const nextErrors: Partial<Record<keyof UserInvitationFormValues, string>> = {};
        const email = values.email.trim();
        if (!email) nextErrors.email = "El correo es obligatorio.";
        else if (!/\S+@\S+\.\S+/.test(email)) nextErrors.email = "Escribe un correo válido.";
        if (!values.roleId || Number(values.roleId) <= 0) nextErrors.roleId = "Selecciona un rol.";
        setErrors(nextErrors);
        return Object.keys(nextErrors).length === 0;
    };

    const submit = async () => {
        if (submitting) return;
        if (!validateLocal()) return;

        setSubmitting(true);
        try {
            const payload: UserInvitationFormValues = {
                email: values.email.trim(),
                roleId: Number(values.roleId),
            };

            if (await userInvitationService.existsByEmail(payload.email)) {
                setErrors((prev) => ({...prev, email: "Este correo ya fue invitado."}));
                return;
            }

            await userInvitationService.create("/send", payload);
            toast.success("Invitación enviada con éxito.");
            onSubmit?.();
        } catch (error) {
            toast.error(apiErrorDetail(error, "No se pudo enviar la invitación."));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <form
            className="flex h-full min-h-0 flex-col"
            noValidate
            onSubmit={(event) => {
                event.preventDefault();
                void submit();
            }}
        >
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 pb-4 pt-4">
                <FormIntro icon="fa-paper-plane">
                    Envía una invitación con el rol que tendrá disponible el usuario al aceptar.
                </FormIntro>

                <FormField label="Correo" required error={errors.email}>
                    {({id, describedBy, invalid}) => (
                        <input
                            id={id}
                            type="email"
                            autoComplete="off"
                            className="input input-sm w-full"
                            placeholder="correo@ejemplo.com"
                            value={values.email}
                            aria-describedby={describedBy}
                            aria-invalid={invalid || undefined}
                            aria-required
                            onChange={(event) => setField("email", event.target.value)}
                        />
                    )}
                </FormField>

                <FormField label="Rol" required error={errors.roleId}>
                    {({id, describedBy, invalid}) => (
                        <SearchSelect
                            id={id}
                            describedBy={describedBy}
                            text="Buscar rol"
                            hasError={invalid}
                            value={values.roleId || undefined}
                            options={roleOptions}
                            onSearch={loadRoles}
                            onSelect={(value) => setField("roleId", Number(value ?? 0))}
                            className="select-sm w-full"
                        />
                    )}
                </FormField>
            </div>

            <FormFooter onCancel={onCancel} pending={submitting} submitLabel="Enviar invitación" icon="fa-paper-plane" pendingLabel="Enviando..."/>
        </form>
    );
};
