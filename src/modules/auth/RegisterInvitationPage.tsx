import {Link, Navigate, useNavigate, useSearchParams} from "react-router-dom";
import {useEffect, useState} from "react";

import {AuthShell} from "../../components/ui/layout/AuthShell.tsx";
import {PublicUserService} from "../../services/public/PublicUserService.ts";
import {UserInvitationRegistrationDetails} from "../../services/public/PublicUserService.ts";
import {RegisterInvitationForm} from "./RegisterInvitationForm.tsx";
import {resolveErrorPath} from "../errors/resolveErrorPath.ts";

const publicUserService = PublicUserService.instance;

export const RegisterInvitationPage = () => {
    const navigate = useNavigate();
    const [params] = useSearchParams();
    const token = params.get("token")?.trim() ?? "";
    const [validating, setValidating] = useState(true);
    const [isValid, setIsValid] = useState(false);
    // Por qué no sirve el enlace: usado, anulado, vencido o inválido
    const [unavailable, setUnavailable] = useState("");
    const [details, setDetails] = useState<UserInvitationRegistrationDetails | null>(null);

    useEffect(() => {
        if (!token) {
            setValidating(false);
            setIsValid(false);
            return;
        }

        publicUserService.registrationDetails(token)
            .then((value) => {
                setDetails(value);
                setIsValid(true);
            })
            .catch((error: {status?: number; message?: string; errorCode?: string}) => {
                if (error.errorCode?.startsWith("INVITATION_")) setUnavailable(error.message ?? "La invitación ya no está disponible.");
                const errorPath = resolveErrorPath(error);
                if (errorPath) {
                    navigate(errorPath, {replace: true});
                    return;
                }
                setIsValid(false);
            })
            .finally(() => setValidating(false));
    }, [navigate, token]);

    if (!token) return <Navigate to="/auth/login" replace/>;
    if (validating) {
        return (
            <AuthShell
                title="Validando invitación"
                description="Estamos verificando el enlace antes de mostrar el registro."
                accentTitle="Preparamos el acceso público para que completes tu perfil institucional."
                variant="login"
                form={
                    <div className="auth-minimal-form">
                        <div className="rounded-[22px] border p-5 text-sm font-semibold" style={{borderColor: "var(--border-soft)", background: "var(--surface-muted)", color: "var(--text-secondary)"}}>
                            <div className="flex items-center justify-center gap-3">
                                <i className="fa fa-spinner fa-spin"/>
                                <span>Comprobando tu invitación…</span>
                            </div>
                        </div>
                    </div>
                }
            />
        );
    }

    if (unavailable) {
        return (
            <AuthShell
                title="Invitación no disponible"
                description="No se puede completar el registro con este enlace."
                accentTitle="Pide al colegio que te envíe una invitación nueva."
                variant="login"
                form={
                    <div className="auth-minimal-form">
                        <p role="alert" className="rounded-[22px] border p-5 text-sm font-semibold" style={{borderColor: "var(--border-soft)", background: "var(--surface-muted)", color: "var(--text-primary)"}}>
                            {unavailable}
                        </p>
                        <Link to="/auth/login" className="btn btn-primary flex justify-center">Ir a iniciar sesión</Link>
                    </div>
                }
            />
        );
    }

    if (!isValid) return <Navigate to="/auth/login" replace/>;

    return (
        <AuthShell
            accentTitle="Activa tu cuenta institucional, sube tu foto y configura tus credenciales para entrar al sistema del colegio."
            variant="login"
            title={details?.existingUser ? "Unirse al colegio" : "Completar registro"}
            description={details?.existingUser ? "Confirma para asociar tu cuenta al colegio." : "Crea tu acceso con la invitación recibida."}
            form={<RegisterInvitationForm token={token} existingUser={details?.existingUser ? details : undefined}/>} 
        />
    );
};
