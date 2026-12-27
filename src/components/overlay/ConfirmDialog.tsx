import {CenterModal} from "../shared/CenterModal.tsx";

type Props = {
    isOpen: boolean;
    title: string;
    /** Qué pasará al confirmar, en una o dos frases. */
    description: string;
    confirmLabel: string;
    cancelLabel?: string;
    loading?: boolean;
    /** `primary` para acciones que generan o copian algo; `danger` para las que quitan o desactivan. */
    tone?: "danger" | "primary";
    onConfirm: VoidFunction;
    onCancel: VoidFunction;
};

/** Confirmación de una acción antes de ejecutarla. */
export const ConfirmDialog = ({isOpen, title, description, confirmLabel, cancelLabel = "Cancelar", loading, tone = "danger", onConfirm, onCancel}: Props) => (
    <CenterModal title={title} description={description} isOpen={isOpen} onClose={onCancel} className="max-w-md">
        <div className="flex flex-wrap justify-end gap-2">
            <button type="button" className="btn btn-sm" disabled={loading} onClick={onCancel}>{cancelLabel}</button>
            <button type="button" className={`btn btn-sm ${tone === "danger" ? "btn-danger" : "btn-primary"}`} disabled={loading} aria-busy={loading} onClick={onConfirm}>
                {loading && <i className="fa fa-spinner fa-spin"/>}{confirmLabel}
            </button>
        </div>
    </CenterModal>
);
