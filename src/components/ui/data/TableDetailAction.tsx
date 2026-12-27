import {Link, To} from "react-router-dom";
import clsx from "clsx";

/** Acción de fila de las tablas: navega (`to`) o ejecuta (`onClick`), siempre a la derecha. */
export const TableDetailAction = ({
                                      to,
                                      state,
                                      onClick,
                                      label = "Detalles",
                                      ariaLabel,
                                      expanded,
                                      disabled = false,
                                  }: {
    to?: To;
    state?: unknown;
    onClick?: () => void;
    label?: string;
    /** Cuando hace falta distinguir la fila para un lector de pantalla. */
    ariaLabel?: string;
    /** Para filas que se despliegan. */
    expanded?: boolean;
    disabled?: boolean;
}) => {
    // En teléfono "Detalles" queda solo como flecha: la columna está fija y debe ocupar poco.
    const iconOnPhone = label === "Detalles";
    const className = clsx("table-link whitespace-nowrap", disabled && "pointer-events-none opacity-50",
        iconOnPhone && "max-sm:min-h-10 max-sm:min-w-10 max-sm:justify-center");
    const content = (
        <>
            <span className={iconOnPhone ? "max-sm:sr-only" : undefined}>{label}</span>
            <i className={clsx("fa text-2xs", expanded === undefined ? "fa-chevron-right" : expanded ? "fa-chevron-up" : "fa-chevron-down")}
               aria-hidden="true"/>
        </>
    );

    if (!to || disabled) {
        return (
            <button type="button" className={className} disabled={disabled || !onClick} onClick={onClick}
                    aria-label={ariaLabel} aria-expanded={expanded}>
                {content}
            </button>
        );
    }

    return (
        <Link to={to} state={state} className={className} aria-label={ariaLabel}>
            {content}
        </Link>
    );
};
