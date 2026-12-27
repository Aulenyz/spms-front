import {useId, useState} from "react";

import {CenterModal} from "../../../components/shared/CenterModal.tsx";
import {ErrorNotice} from "../../academic/ConfigField.tsx";

export const MAX_REASON = 500;

type Props = {
    title: string;
    description: string;
    confirmLabel: string;
    isOpen: boolean;
    /** Ejecuta la acción; debe rechazar con el mensaje a mostrar si falla. */
    onConfirm: (reason: string) => Promise<void>;
    onClose: () => void;
};

/** Modal que exige un motivo (obligatorio, hasta 500 caracteres) antes de bloquear o reabrir. */
export const ReasonModal = ({title, description, confirmLabel, isOpen, onConfirm, onClose}: Props) => {
    const id = useId();
    const [reason, setReason] = useState("");
    const [touched, setTouched] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const trimmed = reason.trim();
    const invalid = trimmed.length === 0;

    const close = () => {
        if (busy) return;
        setReason("");
        setTouched(false);
        setError(null);
        onClose();
    };

    const submit = async () => {
        setTouched(true);
        if (invalid) return;
        setBusy(true);
        setError(null);
        try {
            await onConfirm(trimmed);
            setReason("");
            setTouched(false);
            onClose();
        } catch (failure) {
            setError(failure instanceof Error ? failure.message : "No se pudo completar la acción.");
        } finally {
            setBusy(false);
        }
    };

    return (
        <CenterModal title={title} description={description} isOpen={isOpen} className="max-w-lg" onClose={close}>
            <form noValidate className="space-y-4" onSubmit={(event) => {
                event.preventDefault();
                void submit();
            }}>
                {error && <ErrorNotice>{error}</ErrorNotice>}
                <div>
                    <label htmlFor={id} className="form-label">Motivo<span aria-hidden="true">*</span></label>
                    <textarea id={id} className="textarea w-full" rows={4} maxLength={MAX_REASON} value={reason} autoFocus aria-required
                              aria-invalid={touched && invalid ? true : undefined}
                              aria-describedby={`${id}-help`}
                              onChange={(event) => setReason(event.target.value)}/>
                    <p id={`${id}-help`} role={touched && invalid ? "alert" : undefined}
                       className={`mt-1 text-xs ${touched && invalid ? "text-status-danger" : "text-fg-muted"}`}>
                        {touched && invalid ? "El motivo es obligatorio." : `Queda registrado con tu nombre y la fecha. ${reason.length}/${MAX_REASON}`}
                    </p>
                </div>
                <div className="flex justify-end gap-2">
                    <button type="button" className="btn btn-sm" disabled={busy} onClick={close}>Cancelar</button>
                    <button type="submit" className="btn btn-sm btn-primary" disabled={busy}>{busy ? "Procesando..." : confirmLabel}</button>
                </div>
            </form>
        </CenterModal>
    );
};
