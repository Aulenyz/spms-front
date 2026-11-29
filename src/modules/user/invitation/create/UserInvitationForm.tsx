import {useEffect, useMemo, useState} from "react";
import {toast} from "react-toastify";

import {UserInvitationFormValues, UserRole} from "../../../../domain/model/user/user.ts";
import {Pagination} from "../../../../domain/filters/Page.ts";
import {SelectOption} from "../../../../components/io/output/Select.tsx";
import {SearchSelect} from "../../../../components/io/input/SearchSelect.tsx";
import {RoleService} from "../../../../services/user/RoleService.ts";
import {UserInvitationService} from "../../../../services/user/UserInvitationService.ts";
import {Button} from "../../../../components/ui/Button.tsx";
import {Card} from "../../../../components/ui/Card.tsx";
import {Icon} from "../../../../components/ui/Icon.tsx";
import {FormField} from "../../../../components/forms/FormField.tsx";

const roleService = RoleService.instance;
const userInvitationService = UserInvitationService.instance;

export const UserInvitationForm = ({onSubmit}: { onSubmit?: () => void }) => {
    const [submitting, setSubmitting] = useState(false);
    const [roleOptions, setRoleOptions] = useState<SelectOption[]>([]);
    const [errors, setErrors] = useState<Partial<Record<keyof UserInvitationFormValues, string>>>({});
    const [values, setValues] = useState<UserInvitationFormValues>({
        email: "",
        roleId: 0,
    });

    const canSubmit = useMemo(() => {
        const email = values.email.trim();
        return Boolean(email) && /\S+@\S+\.\S+/.test(email) && Number(values.roleId) > 0;
    }, [values]);

    const loadRoles = (term: string = "") => {
        roleService.search({term}, Pagination.ofSize(20)).then((page) => {
            setRoleOptions(
                page.content.map((role: UserRole) => ({
                    value: role.id,
                    description: role.name,
                }))
            );
        }, () => toast.error("Problemas cargando los roles."));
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
        else if (!/\S+@\S+\.\S+/.test(email)) nextErrors.email = "Introduce un correo válido.";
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
        } catch {
            toast.error("Error enviando la invitación.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <form
            className="relative flex h-full flex-col gap-4 px-5 pb-24 pt-4"
            noValidate
            onSubmit={(event) => {
                event.preventDefault();
                void submit();
            }}
        >
            <Card padding="sm" elevated>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-fg-muted">Datos principales</p>
                <p className="mt-1 text-sm font-semibold text-fg-secondary">
                    Envía una invitación con el rol que tendrá disponible el usuario al aceptar.
                </p>
            </Card>

            <FormField label="Correo" required error={errors.email}>
                {({id, describedBy, invalid}) => (
                    <div className="input input-sm w-full">
                        <Icon name="fa-envelope" className="me-1"/>
                        <input
                            id={id}
                            type="email"
                            autoComplete="off"
                            placeholder="correo@ejemplo.com"
                            value={values.email}
                            aria-describedby={describedBy}
                            aria-invalid={invalid || undefined}
                            aria-required
                            onChange={(event) => setField("email", event.target.value)}
                        />
                    </div>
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

            <div className="absolute bottom-5 left-5 right-5 flex items-center justify-end gap-2">
                <Button variant="secondary" size="sm" onClick={onSubmit} disabled={submitting}>
                    Cancelar
                </Button>
                <Button type="submit" size="sm" loading={submitting} disabled={!canSubmit} trailingIcon="fa-paper-plane">
                    {submitting ? "Enviando..." : "Enviar invitación"}
                </Button>
            </div>
        </form>
    );
};
