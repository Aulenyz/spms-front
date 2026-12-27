import {lazy, Suspense} from "react";
import {Skeleton} from "../../../components/ui/Skeleton.tsx";
import {bucketLabel, DashboardChart, formatFigure, formatHeadline, hasData} from "../../../domain/dashboard/Dashboard.ts";

const DashboardGraph = lazy(() => import("./DashboardGraph.tsx"));

const ICON: Record<string, string> = {
    "finance.billed-collected": "fa-chart-column",
    "finance.methods": "fa-wallet",
    "finance.categories": "fa-tags",
    "enrollment.evolution": "fa-chart-area",
    "enrollment.levels": "fa-layer-group",
    "attendance.trend": "fa-chart-area",
    "attendance.courses": "fa-ranking-star",
    "academic.periods": "fa-chart-column",
    "academic.courses": "fa-ranking-star",
    "assistant": "fa-wand-magic-sparkles",
};

const seriesColor = (index: number) => `var(--chart-${(index % 6) + 1})`;
const sum = (values: (number | null)[]) => values.reduce<number>((total, value) => total + (value ?? 0), 0);

/**
 * La cifra de una serie en la leyenda. La del asistente la trae el servidor cuando la hay: un promedio o un saldo
 * no salen de sumar los puntos.
 */
const seriesTotal = (chart: DashboardChart, series: DashboardChart["series"][number]) =>
    chart.code === "assistant" ? series.total ?? null : sum(series.values);
const Dot = ({color}: {color: string}) => <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{background: color}} aria-hidden="true"/>;

const Graph = ({chart}: {chart: DashboardChart}) => (
    <Suspense fallback={<Skeleton className="h-full w-full"/>}>
        <DashboardGraph chart={chart}/>
    </Suspense>
);

/** Lista ordenada con una barra por fila: se lee sin gráfica y sin depender del color. */
const Ranking = ({chart}: {chart: DashboardChart}) => {
    const values = chart.series[0]?.values ?? [];
    // Porcentajes y notas se miden sobre 100; los montos, sobre el mayor de la lista
    const full = chart.unit === "PERCENT" || chart.unit === "SCORE" ? 100 : Math.max(...values.map((value) => value ?? 0), 1);
    return (
        <ol className="max-h-[280px] space-y-3.5 overflow-y-auto pe-1" tabIndex={0} aria-label={chart.title}>
            {chart.labels.map((label, index) => (
                <li key={`${label}-${index}`} className="flex items-center gap-3">
                    <span className="dash-icon text-xs font-extrabold" aria-hidden="true">{index + 1}</span>
                    <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-baseline justify-between gap-3 text-sm">
                            <span className="min-w-0 truncate font-semibold" style={{color: "var(--text-secondary)"}}>{label}</span>
                            <strong className="shrink-0" style={{color: "var(--text-primary)"}} title={formatFigure(values[index], chart.unit)}>{formatHeadline(values[index], chart.unit)}</strong>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full" style={{background: "var(--surface-soft)"}} aria-hidden="true">
                            <div className="dash-bar h-2 rounded-full" style={{width: `${Math.min(100, ((values[index] ?? 0) / full) * 100)}%`}}/>
                        </div>
                    </div>
                </li>
            ))}
        </ol>
    );
};

/** La dona con su total en el centro y, al lado, cuánto es cada parte. */
const Parts = ({chart}: {chart: DashboardChart}) => {
    const values = chart.series[0]?.values ?? [];
    const total = sum(values);
    return (
        <div className="flex min-h-[280px] flex-col items-center justify-center gap-4 sm:flex-row xl:flex-col 2xl:flex-row">
            <div className="relative h-[200px] w-[200px] shrink-0" aria-hidden="true">
                <Graph chart={chart}/>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <strong className="text-lg font-extrabold" style={{color: "var(--text-primary)"}}>{formatHeadline(total, chart.unit)}</strong>
                    <span className="text-xs font-semibold" style={{color: "var(--text-tertiary)"}}>Total</span>
                </div>
            </div>
            <ul className="w-full min-w-0 space-y-2">
                {chart.labels.map((label, index) => (
                    <li key={label} className="flex items-center gap-2 text-sm">
                        <Dot color={seriesColor(index)}/>
                        <span className="min-w-0 truncate" style={{color: "var(--text-secondary)"}}>{label}</span>
                        <strong className="ms-auto shrink-0" style={{color: "var(--text-primary)"}}>{formatHeadline(values[index], chart.unit)}</strong>
                        <span className="w-10 shrink-0 text-right text-xs" style={{color: "var(--text-tertiary)"}}>{Math.round(((values[index] ?? 0) / total) * 100)} %</span>
                    </li>
                ))}
            </ul>
        </div>
    );
};

/** Lo mismo que dibuja la gráfica: para lectores de pantalla o, con `visible`, escrito bajo ella. */
const DataTable = ({chart, visible = false}: {chart: DashboardChart; visible?: boolean}) => (
    <table className={visible
        ? "mt-3 w-full text-xs tabular-nums [&_td]:border-t [&_td]:border-line [&_td]:py-1.5 [&_td]:text-right [&_th]:py-1.5 [&_th]:text-right [&_th:first-child]:text-left [&_tbody_th]:border-t [&_tbody_th]:border-line [&_tbody_th]:font-semibold"
        : "sr-only"}>
        <caption className="sr-only">{chart.title}</caption>
        <thead>
        <tr>
            <th scope="col">{chart.step ? "Fecha" : "Grupo"}</th>
            {chart.series.map((series) => <th key={series.name} scope="col">{series.name}</th>)}
        </tr>
        </thead>
        <tbody>
        {chart.labels.map((label, index) => (
            <tr key={`${label}-${index}`}>
                <th scope="row">{bucketLabel(label, chart.step)}</th>
                {chart.series.map((series) => <td key={series.name}>{formatFigure(series.values[index], chart.unit)}</td>)}
            </tr>
        ))}
        </tbody>
    </table>
);

/** Las barras tumbadas crecen con sus filas para que ninguna quede aplastada. */
const graphHeight = (chart: DashboardChart) => chart.type === "BAR" && !chart.step && !chart.upright
    ? Math.max(260, chart.labels.length * (12 + 14 * chart.series.length))
    : 260;

const Body = ({chart}: {chart: DashboardChart}) => {
    if (!hasData(chart)) {
        return (
            <div className="flex h-[280px] flex-col items-center justify-center gap-3 text-center text-sm" style={{color: "var(--text-tertiary)"}}>
                <span className="dash-icon h-12 w-12 text-lg" aria-hidden="true"><i className={`fa ${ICON[chart.code] ?? "fa-chart-simple"}`}/></span>
                Sin datos en este rango.
            </div>
        );
    }
    if (chart.type === "RANKING") return <Ranking chart={chart}/>;
    return (
        <>
            {chart.series.length > 1 && (
                <ul className="mb-3 flex flex-wrap gap-x-6 gap-y-2">
                    {chart.series.map((series, index) => (
                        <li key={series.name}>
                            <span className="flex items-center gap-2 text-xs font-semibold" style={{color: "var(--text-secondary)"}}>
                                <Dot color={seriesColor(index)}/>{series.name}
                            </span>
                            {seriesTotal(chart, series) !== null && (
                                <strong className="block text-lg font-extrabold" style={{color: "var(--text-primary)"}}>{formatHeadline(seriesTotal(chart, series), chart.unit)}</strong>
                            )}
                        </li>
                    ))}
                </ul>
            )}
            {chart.type === "DOUGHNUT" ? <Parts chart={chart}/> : (
                <div className="min-w-0" style={{height: graphHeight(chart)}} aria-hidden="true"><Graph chart={chart}/></div>
            )}
            {/* En un comparativo de totales las cifras importan tanto como las barras */}
            <DataTable chart={chart} visible={chart.code === "assistant" && chart.type === "BAR" && !chart.upright}/>
        </>
    );
};

export const ChartCard = ({chart}: {chart: DashboardChart}) => (
    <section className="surface-card flex min-w-0 flex-col">
        <header className="flex items-center gap-3 px-4 pt-4 sm:px-5 sm:pt-5">
            <span className="dash-icon" aria-hidden="true"><i className={`fa ${ICON[chart.code] ?? "fa-chart-simple"}`}/></span>
            <h2 className="surface-card-title">{chart.title}</h2>
        </header>
        <div className="surface-card-content flex-1"><Body chart={chart}/></div>
    </section>
);
