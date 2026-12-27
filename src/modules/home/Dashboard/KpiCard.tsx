import {DashboardKpi, formatFigure, formatHeadline} from "../../../domain/dashboard/Dashboard.ts";
import {KpiIcon} from "../../../domain/dashboard/areas.ts";
import {ChangePill} from "./ChangePill.tsx";

/** Una cifra del rango con su cambio respecto al rango anterior. Cabe de a dos en un teléfono. */
export const KpiCard = ({kpi}: {kpi: DashboardKpi}) => (
    <article className="surface-card dash-kpi min-w-0 space-y-2 p-3.5 sm:p-5">
        <div className="flex items-start justify-between gap-2">
            <h3 className="metric-card-label">{kpi.name}</h3>
            <span className="dash-icon" aria-hidden="true"><i className={`fa ${KpiIcon[kpi.code] ?? "fa-chart-simple"}`}/></span>
        </div>
        {/* La cifra exacta queda al pasar el cursor */}
        <p className="break-words text-lg font-bold tracking-tight sm:text-2xl lg:text-xl 2xl:text-2xl" style={{color: "var(--text-primary)"}}
           title={formatFigure(kpi.value, kpi.unit)}>
            {formatHeadline(kpi.value, kpi.unit)}
        </p>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs" style={{color: "var(--text-tertiary)"}}>
            <ChangePill kpi={kpi}/>
            <span>{kpi.previous === null || kpi.value === null ? "Sin comparación" : `Antes: ${formatHeadline(kpi.previous, kpi.unit)}`}</span>
        </div>
    </article>
);
