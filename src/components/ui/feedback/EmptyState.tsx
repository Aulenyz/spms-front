import {ReactNode} from "react";
import {cn} from "../../../lib/cn.ts";

type EmptyStateProps = {
    title: string;
    /** Opcional; antes era obligatorio, los usos existentes siguen siendo válidos. */
    description?: string;
    icon?: string;
    /** Acción asociada (crear, limpiar filtros, reintentar). */
    action?: ReactNode;
    /** empty: sin datos; filtered: sin resultados por filtros; error: fallo de carga; forbidden: sin permiso. */
    variant?: "empty" | "filtered" | "error" | "forbidden";
    compact?: boolean;
};

const defaultIcon: Record<NonNullable<EmptyStateProps["variant"]>, string> = {
    empty: "fa-box-open",
    filtered: "fa-filter-circle-xmark",
    error: "fa-triangle-exclamation",
    forbidden: "fa-lock",
};

export const EmptyState = ({title, description, icon, action, variant = "empty", compact = false}: EmptyStateProps) => {
    return (
        <div className={cn("empty-state", compact && "py-6")} role={variant === "error" ? "alert" : undefined}>
            <div className="empty-state-icon">
                <i className={`fa ${icon ?? defaultIcon[variant]}`} aria-hidden="true"/>
            </div>
            <div className="space-y-2">
                <h3 className="text-base font-semibold text-[var(--text-primary)]">{title}</h3>
                {description && <p className="text-sm text-[var(--text-secondary)]">{description}</p>}
            </div>
            {action && <div className="mt-1 flex flex-wrap items-center justify-center gap-2">{action}</div>}
        </div>
    );
};
