import {cn} from "../../lib/cn.ts";

type FormFooterProps = {
    onCancel: () => void;
    /** Solo si el botón principal no envía un formulario. */
    onSubmit?: () => void;
    submitLabel?: string;
    pendingLabel?: string;
    pending?: boolean;
    disabled?: boolean;
    cancelLabel?: string;
    /** Icono de la acción principal cuando no es guardar. */
    icon?: string;
    /** Id del formulario cuando el pie queda fuera de él. */
    formId?: string;
    className?: string;
};

/** Pie de todos los formularios: Cancelar y la acción principal, a la derecha. */
export const FormFooter = ({
    onCancel,
    onSubmit,
    submitLabel = "Guardar",
    pendingLabel = "Guardando...",
    pending,
    disabled,
    cancelLabel = "Cancelar",
    icon = "fa-save",
    formId,
    className,
}: FormFooterProps) => (
    <div className={cn("flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-line px-5 py-3", className)}>
        <button type="button" className="btn btn-sm" onClick={onCancel} disabled={pending}>{cancelLabel}</button>
        <button type={onSubmit ? "button" : "submit"} form={formId} onClick={onSubmit} className="btn btn-sm btn-primary"
                disabled={pending || disabled} aria-busy={pending || undefined}>
            {pending ? pendingLabel : submitLabel}
            <i className={cn("fa ms-2", pending ? "fa-spinner fa-spin" : icon)} aria-hidden="true"/>
        </button>
    </div>
);
