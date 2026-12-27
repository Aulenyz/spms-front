import {ReactNode} from "react";
import {cn} from "../../../lib/cn.ts";

const tones = {
    success: "border-green-300 bg-green-100 text-green-800",
    warning: "border-yellow-300 bg-yellow-100 text-yellow-800",
    danger: "border-red-300 bg-red-100 text-red-800",
    info: "border-blue-300 bg-blue-100 text-blue-800",
    neutral: "border-gray-300 bg-gray-100 text-gray-700",
};

export type CountTone = keyof typeof tones;

/** Contador por estado de la barra de una lista. */
export const CountChip = ({label, value, tone = "neutral"}: { label: string; value: ReactNode; tone?: CountTone }) => (
    <span className={cn("flex items-center gap-1 rounded-full border px-2.5 py-1 text-sm", tones[tone])}>
        <span className="font-medium">{label}:</span>
        <span className="font-semibold">{value}</span>
    </span>
);

/**
 * Barra de una pantalla de listado, entre el encabezado y la tabla: contadores a la izquierda y acciones
 * (exportar, carga masiva, nuevo) a la derecha.
 */
export const PageToolbar = ({counts, children}: { counts?: ReactNode; children?: ReactNode }) => (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-ds-xl border border-line bg-surface px-4 py-3 shadow-soft">
        <div className="flex flex-wrap items-center gap-2">{counts}</div>
        {children && <div className="ms-auto flex flex-wrap items-center justify-end gap-2">{children}</div>}
    </div>
);
