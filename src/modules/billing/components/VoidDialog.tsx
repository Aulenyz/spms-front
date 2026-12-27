import {useState} from "react";
import {CenterModal} from "../../../components/shared/CenterModal.tsx";
import {FormField} from "../../../components/forms/FormField.tsx";

type Props = {
    isOpen: boolean;
    title: string;
    /** Qué pasará al anular, en una o dos frases. */
    consequence: string;
    loading?: boolean;
    onConfirm: (reason: string) => void;
    onClose: () => void;
};

/** Confirmación de anulación con su motivo (obligatorio). */
export const VoidDialog = ({isOpen, title, consequence, loading, onConfirm, onClose}: Props) => {
    const [reason, setReason] = useState("");
    const close = () => {
        setReason("");
        onClose();
    };
    return (
        <CenterModal title={title} isOpen={isOpen} onClose={close} className="max-w-lg">
            <div className="space-y-4">
                <p className="rounded-xl px-4 py-3 text-sm" style={{background: "var(--danger-soft)", color: "var(--danger)"}}>
                    <i className="fa fa-triangle-exclamation me-2" aria-hidden="true"/>{consequence}
                </p>
                <FormField label="Motivo" required>
                    <textarea className="textarea w-full" rows={3} maxLength={255} value={reason}
                              placeholder="Ej.: transferencia rechazada por el banco"
                              onChange={(event) => setReason(event.target.value)}/>
                </FormField>
                <div className="flex flex-wrap justify-end gap-2">
                    <button type="button" className="btn btn-sm" disabled={loading} onClick={close}>Cancelar</button>
                    <button type="button" className="btn btn-sm btn-danger" disabled={!reason.trim() || loading}
                            aria-busy={loading || undefined} onClick={() => onConfirm(reason.trim())}>
                        <i className={`fa ${loading ? "fa-spinner fa-spin" : "fa-ban"}`} aria-hidden="true"/>Anular
                    </button>
                </div>
            </div>
        </CenterModal>
    );
};
