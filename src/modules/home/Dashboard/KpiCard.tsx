import {Change, changeOf, DashboardKpi, formatFigure, formatHeadline} from "../../../domain/dashboard/Dashboard.ts";

const ARROW: Record<Change["direction"], string> = {up: "fa-arrow-up", down: "fa-arrow-down", same: "fa-equals"};
const COLOR: Record<Change["verdict"], string> = {better: "var(--success)", worse: "var(--danger)", neutral: "var(--text-secondary)"};
const VERDICT: Record<Change["verdict"], string> = {better: "mejora", worse: "empeora", neutral: ""};

/** Una cifra del rango con su cambio respecto al rango anterior. Cabe de a dos en un teléfono. */
export const KpiCard = ({kpi}: {kpi: DashboardKpi}) => {
    const change = changeOf(kpi);
    return (
        <article className="surface-card min-w-0 space-y-1.5 p-3.5 sm:p-5">
            <h3 className="metric-card-label">{kpi.name}</h3>
            {/* La cifra exacta queda al pasar el cursor */}
            <p className="break-words text-lg font-bold tracking-tight sm:text-2xl lg:text-xl 2xl:text-2xl" style={{color: "var(--text-primary)"}}
               title={formatFigure(kpi.value, kpi.unit)}>
                {formatHeadline(kpi.value, kpi.unit)}
            </p>
            {change ? (
                <p className="text-xs font-semibold" style={{color: COLOR[change.verdict]}}>
                    <i className={`fa ${ARROW[change.direction]} me-1`} aria-hidden="true"/>
                    {change.text}
                    {VERDICT[change.verdict] && <span className="sr-only">, {VERDICT[change.verdict]}</span>}
                    <span className="block font-medium" style={{color: "var(--text-tertiary)"}}>Antes: {formatHeadline(kpi.previous, kpi.unit)}</span>
                </p>
            ) : (
                <p className="text-xs" style={{color: "var(--text-tertiary)"}}>Sin comparación</p>
            )}
        </article>
    );
};
