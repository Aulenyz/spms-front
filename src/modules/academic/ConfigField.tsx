import {cloneElement, isValidElement, ReactElement, ReactNode, useId} from "react";
import {cn} from "../../lib/cn.ts";

type ConfigFieldProps = {
    label: string;
    required?: boolean;
    hint?: string;
    error?: string;
    className?: string;
    /** El control (input, select, textarea); recibe `id` y los atributos aria. */
    children: ReactElement;
};

/**
 * Campo con la etiqueta asociada al control, ayuda opcional y error accesible.
 * Ocupa tres filas (etiqueta, control, ayuda) de la cuadrícula que lo contiene y las comparte con sus vecinos
 * (subgrid), de modo que los controles de una misma fila quedan alineados aunque una etiqueta ocupe dos líneas.
 */
export const ConfigField = ({label, required, hint, error, className, children}: ConfigFieldProps) => {
    const id = useId();
    const hintId = `${id}-hint`;
    const errorId = `${id}-error`;
    const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(" ") || undefined;
    return (
        <div className={cn("grid row-span-3 grid-rows-subgrid gap-y-0 content-start", className)}>
            <label htmlFor={id} className="mb-1 block text-xs font-semibold" style={{color: "var(--text-secondary)"}}>
                {label}{required && <span aria-hidden="true">*</span>}
            </label>
            {isValidElement(children) && cloneElement(children as ReactElement<Record<string, unknown>>, {
                id, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy,
            })}
            {hint && !error && <p id={hintId} className="mt-1 text-xs" style={{color: "var(--text-tertiary)"}}>{hint}</p>}
            {error && <p id={errorId} role="alert" className="mt-1 text-xs text-red-600"><i className="fa fa-warning mr-1" aria-hidden="true"/>{error}</p>}
        </div>
    );
};

/** Aviso de error del servidor o de carga, con reintento opcional. */
export const ErrorNotice = ({children, onRetry}: { children: ReactNode; onRetry?: () => void }) => (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
        <span><i className="fa fa-warning mr-2" aria-hidden="true"/>{children}</span>
        {onRetry && <button type="button" className="btn btn-xs" onClick={onRetry}>Reintentar</button>}
    </div>
);

/** Esqueleto de una tarjeta de formulario mientras carga. */
export const FormSkeleton = ({rows = 4}: { rows?: number }) => (
    <div className="space-y-4" aria-busy="true" aria-label="Cargando">
        {Array.from({length: rows}).map((_, index) => (
            <div key={index} className="space-y-2">
                <div className="h-3 w-28 animate-pulse rounded" style={{background: "var(--surface-muted)"}}/>
                <div className="h-9 w-full animate-pulse rounded-lg" style={{background: "var(--surface-muted)"}}/>
            </div>
        ))}
    </div>
);
