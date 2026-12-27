import {lazy, Suspense} from "react";
import {SurfaceCard} from "../../../components/ui/surfaces/SurfaceCard.tsx";
import {Skeleton} from "../../../components/ui/Skeleton.tsx";
import {bucketLabel, DashboardChart, formatFigure, hasData} from "../../../domain/dashboard/Dashboard.ts";

const DashboardGraph = lazy(() => import("./DashboardGraph.tsx"));

/** Lista ordenada con una barra por fila: se lee sin gráfica y sin depender del color. */
const Ranking = ({chart}: {chart: DashboardChart}) => {
    const values = chart.series[0]?.values ?? [];
    // Porcentajes y notas se miden sobre 100; los montos, sobre el mayor de la lista
    const full = chart.unit === "PERCENT" || chart.unit === "SCORE" ? 100 : Math.max(...values.map((value) => value ?? 0), 1);
    return (
        <ol className="max-h-[280px] space-y-3 overflow-y-auto pe-1" tabIndex={0} aria-label={chart.title}>
            {chart.labels.map((label, index) => (
                <li key={`${label}-${index}`} className="space-y-1">
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                        <span className="min-w-0 truncate" style={{color: "var(--text-secondary)"}}>{label}</span>
                        <strong className="shrink-0" style={{color: "var(--text-primary)"}}>{formatFigure(values[index], chart.unit)}</strong>
                    </div>
                    <div className="h-2 rounded-full" style={{background: "var(--border-soft)"}} aria-hidden="true">
                        <div className="h-2 rounded-full" style={{background: "var(--accent)", width: `${Math.min(100, ((values[index] ?? 0) / full) * 100)}%`}}/>
                    </div>
                </li>
            ))}
        </ol>
    );
};

/** Lo mismo que dibuja la gráfica, para lectores de pantalla. */
const DataTable = ({chart}: {chart: DashboardChart}) => (
    <table className="sr-only">
        <caption>{chart.title}</caption>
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

export const ChartCard = ({chart}: {chart: DashboardChart}) => (
    <SurfaceCard title={chart.title} className="min-w-0">
        {!hasData(chart) ? (
            <p className="flex h-[280px] items-center justify-center text-center text-sm" style={{color: "var(--text-tertiary)"}}>
                Sin datos en este rango.
            </p>
        ) : chart.type === "RANKING" ? (
            <Ranking chart={chart}/>
        ) : (
            <>
                <div className="relative h-[280px] min-w-0" aria-hidden="true">
                    <Suspense fallback={<Skeleton className="h-full w-full"/>}>
                        <DashboardGraph chart={chart}/>
                    </Suspense>
                </div>
                <DataTable chart={chart}/>
            </>
        )}
    </SurfaceCard>
);
