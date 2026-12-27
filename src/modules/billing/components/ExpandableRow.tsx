import {ReactNode} from "react";

/** Imprimir desde la última columna de una fila; en pantallas angostas queda solo el ícono. */
export const PrintRowAction = ({busy, ariaLabel, onClick}: {busy: boolean; ariaLabel: string; onClick: () => void}) => (
    <button type="button" className="table-link whitespace-nowrap max-xl:min-h-10 max-xl:min-w-10 max-xl:justify-center"
            disabled={busy} title="Imprimir" aria-label={ariaLabel} onClick={onClick}>
        <i className={`fa ${busy ? "fa-spinner fa-spin" : "fa-print"}`} aria-hidden="true"/>
        <span className="max-xl:sr-only">Imprimir</span>
    </button>
);

/**
 * Fila extra con el detalle de la anterior. Ocupa el ancho visible aunque la tabla se desplace: el contenedor
 * de la tabla debe declarar `[container-type:inline-size]`.
 */
export const DetailRow = ({colSpan, children}: {colSpan: number; children: ReactNode}) => (
    <tr className="hover:!bg-transparent">
        <td colSpan={colSpan}>
            <div className="sticky left-4 w-[calc(100cqw-2rem)] whitespace-normal rounded-2xl p-4" style={{background: "var(--surface-muted)"}}>
                {children}
            </div>
        </td>
    </tr>
);

export const DetailField = ({label, children, wide}: {label: string; children: ReactNode; wide?: boolean}) => (
    <div className={wide ? "sm:col-span-2" : undefined}>
        <dt className="text-xs" style={{color: "var(--text-tertiary)"}}>{label}</dt>
        <dd className="mt-0.5 text-sm font-semibold" style={{color: "var(--text-primary)"}}>{children || "—"}</dd>
    </div>
);
