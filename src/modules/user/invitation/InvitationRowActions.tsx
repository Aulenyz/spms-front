import {useState} from "react";
import {toast} from "react-toastify";
import {ConfirmDialog} from "../../../components/overlay/ConfirmDialog.tsx";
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
    const [confirming, setConfirming] = useState(false);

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
            setConfirming(false);
        }
    };

    return (
        <>
            <div className="flex justify-end gap-1">
                <button type="button" className="table-link whitespace-nowrap" title="Reenviar invitación" aria-label={`Reenviar invitación a ${email}`}
                        disabled={running !== null}
                        onClick={() => void run("resend", onResend, "Invitación reenviada con éxito.", "No se pudo reenviar la invitación.")}>
                    <i className={`fa ${running === "resend" ? "fa-spinner fa-spin" : "fa-paper-plane sm:hidden"}`} aria-hidden="true"/>
                    <span className="max-sm:sr-only">Reenviar</span>
                </button>
                <button type="button" className="table-link whitespace-nowrap" title="Anular invitación" aria-label={`Anular invitación a ${email}`}
                        disabled={running !== null} onClick={() => setConfirming(true)}>
                    <i className="fa fa-ban sm:hidden" aria-hidden="true"/>
                    <span className="max-sm:sr-only">Anular</span>
                </button>
            </div>
            <ConfirmDialog isOpen={confirming} title="Anular invitación"
                           description={`¿Anular la invitación de ${email}? Su enlace dejará de funcionar.`}
                           confirmLabel="Anular" loading={running === "cancel"}
                           onConfirm={() => void run("cancel", onCancel, "Invitación anulada con éxito.", "No se pudo anular la invitación.")}
                           onCancel={() => running === null && setConfirming(false)}/>
        </>
    );
};
