import {CenterModal} from "../shared/CenterModal.tsx";

type Props = {
    isOpen: boolean;
    title: string;
    /** Qué pasará al confirmar, en una o dos frases. */
    description: string;
    confirmLabel: string;
    cancelLabel?: string;
    loading?: boolean;
    onConfirm: VoidFunction;
    onCancel: VoidFunction;
};

/** Confirmación de una acción que desactiva o descarta algo. */
export const ConfirmDialog = ({isOpen, title, description, confirmLabel, cancelLabel = "Cancelar", loading, onConfirm, onCancel}: Props) => (
    <CenterModal title={title} description={description} isOpen={isOpen} onClose={onCancel} className="max-w-md">
        <div className="flex flex-wrap justify-end gap-2">
            <button type="button" className="btn btn-sm" disabled={loading} onClick={onCancel}>{cancelLabel}</button>
            <button type="button" className="btn btn-sm btn-danger" disabled={loading} aria-busy={loading} onClick={onConfirm}>
                {loading && <i className="fa fa-spinner fa-spin"/>}{confirmLabel}
            </button>
        </div>
    </CenterModal>
);
