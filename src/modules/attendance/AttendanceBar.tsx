import {formatPct} from "../../domain/attendance/Attendance.ts";

/** Porcentaje de asistencia con barra; el riesgo se indica con color y con el ícono, no solo con el color. */
export const AttendanceBar = ({pct, atRisk, label}: { pct: number | null; atRisk: boolean; label: string }) => {
    if (pct === null || pct === undefined) {
        return <span className="text-xs" style={{color: "var(--text-tertiary)"}}>Sin clases</span>;
    }
    const value = Math.max(0, Math.min(100, Number(pct)));
    const color = atRisk ? "var(--danger)" : "var(--success)";
    return (
        <div className="flex min-w-[120px] items-center gap-2">
            <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}
                 className="h-2 flex-1 overflow-hidden rounded-full" style={{background: "var(--surface-soft)"}}>
                <div className="h-full rounded-full" style={{width: `${value}%`, background: color}}/>
            </div>
            <span className="w-16 shrink-0 text-right text-xs font-bold tabular-nums" style={{color}}>
                {atRisk && <i className="fa fa-triangle-exclamation me-1" aria-hidden="true"/>}{formatPct(pct)}
            </span>
        </div>
    );
};
