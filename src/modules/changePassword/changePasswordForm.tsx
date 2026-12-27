import {ChangePasswordService} from "../../services/account/ChangePasswordService.ts";
import {UseForm} from "../../domain/types/steoreotype.ts";
import {ChangePassword} from "../../domain/model/account/ChangePassword.ts";
import {useForm} from "react-hook-form";
import {yupResolver} from "@hookform/resolvers/yup";
import {toast} from "react-toastify";
import {NavigateFunction, useNavigate} from "react-router-dom";
import {PasswordInput} from "../../components/io/PasswordInput.tsx";
import {changePasswordSchema} from "../../contexts/changePassword/changePasswordSchema.ts";
import {useState} from "react";
import {useAuthContext} from "../../contexts/AuthContext.tsx";
import {AuthService} from "../../services/auth/AuthService.ts";
import {apiErrorDetail} from "../../utils/apiError.ts";

const changePasswordService: ChangePasswordService = ChangePasswordService.instance;
export const ChangePasswordForm = ({onSubmit}: { onSubmit?: () => void }) => {

    const navigate: NavigateFunction = useNavigate();
    const [saving, setSaving] = useState(false);
    const {refreshToken} = useAuthContext();

    const {register, handleSubmit, formState: {errors}}: UseForm<ChangePassword> = useForm<ChangePassword>({
        resolver: yupResolver(changePasswordSchema),
        defaultValues: {},
        reValidateMode: 'onChange'
    });

    const doChangePassword = (params: ChangePassword) => {
        if (saving) return;
        setSaving(true);
        changePasswordService
            .change(params)
            .then(async ({token}) => {
                // El cambio cierra las sesiones abiertas: esta sigue con el token que devuelve la API
                AuthService.instance.replaceToken(token);
                await refreshToken().catch(() => undefined);
                toast.success('Contraseña actualizada. Se cerraron tus otras sesiones.');
                onSubmit?.();
                navigate('/home');
            }, (error) => {
                toast.error(apiErrorDetail(error, 'No se pudo cambiar la contraseña. Revisa la actual e inténtalo de nuevo.'));
            })
            .finally(() => setSaving(false));
    }

    return (
        <form className="space-y-5 p-4" name="ChangePasswordForm" onSubmit={handleSubmit(doChangePassword)}>
            <div className="rounded-[22px] border p-4" style={{borderColor: "var(--border-soft)", background: "var(--surface)", boxShadow: "var(--shadow-soft)"}}>
                <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{color: "var(--text-tertiary)"}}>
                    Seguridad
                </div>
                <div className="mt-1 text-sm font-semibold" style={{color: "var(--text-secondary)"}}>
                    Actualiza tu contraseña para mantener tu cuenta protegida.
                </div>
            </div>

            <div className="grid gap-4">
                <PasswordInput
                    label={'Contraseña actual'}
                    type="password"
                    {...register('currentPassword')}
                    error={errors.currentPassword?.message}
                />
                <PasswordInput
                    label={'Nueva contraseña'}
                    type="password"
                    {...register('newPassword')}
                    error={errors.newPassword?.message}
                />
                <PasswordInput
                    label={'Confirmar contraseña'}
                    type="password"
                    {...register('confirmPassword')}
                    error={errors.confirmPassword?.message}
                />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
                <button type="submit" className="btn btn-sm btn-primary" disabled={saving}>
                    {saving ? "Guardando..." : "Cambiar contraseña"}
                    <i className="fa fa-key ms-2"/>
                </button>
            </div>
        </form>
    )
}
