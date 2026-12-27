import {useState} from "react";
import {toast} from "react-toastify";
import {apiErrorDetail} from "../../../utils/apiError.ts";

type Props = {
    email: string;
    onResend: () => Promise<unknown>;
    onCancel: () => Promise<unknown>;
    /** Refrescar la lista después de cualquiera de las dos. */
    onDone: () => Promise<unknown>;
};

/** Reenviar (renueva el vencimiento) o anular una invitación pendiente. */
export const InvitationRowActions = ({email, onResend, onCancel, onDone}: Props) => {
    const [running, setRunning] = useState<"resend" | "cancel" | null>(null);

    const run = async (action: "resend" | "cancel", request: () => Promise<unknown>, success: string, failure: string) => {
        setRunning(action);
        try {
            await request();
            toast.success(success);
            await onDone();
        } catch (error) {
            toast.error(apiErrorDetail(error, failure));
        } finally {
            setRunning(null);
        }
    };

    return (
        <span className="inline-flex gap-1">
            <button type="button" className="icon-button h-9 w-9" title="Reenviar invitación" aria-label={`Reenviar invitación a ${email}`}
                    disabled={running !== null}
                    onClick={() => void run("resend", onResend, "Invitación reenviada.", "No se pudo reenviar la invitación.")}>
                <i className={`fa ${running === "resend" ? "fa-spinner fa-spin" : "fa-paper-plane"}`} aria-hidden="true"/>
            </button>
            <button type="button" className="icon-button h-9 w-9" title="Anular invitación" aria-label={`Anular invitación a ${email}`}
                    disabled={running !== null}
                    onClick={() => {
                        if (window.confirm(`¿Anular la invitación de ${email}? Su enlace dejará de funcionar.`))
                            void run("cancel", onCancel, "Invitación anulada.", "No se pudo anular la invitación.");
                    }}>
                <i className={`fa ${running === "cancel" ? "fa-spinner fa-spin" : "fa-ban"}`} aria-hidden="true"/>
            </button>
        </span>
    );
};
