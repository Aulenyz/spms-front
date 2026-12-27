import {keepPreviousData, useQuery} from "@tanstack/react-query";
import {queryKeys} from "../../../app/query/queryKeys.ts";
import {LoadError} from "../../../components/ui/feedback/LoadError.tsx";
import {Skeleton} from "../../../components/ui/Skeleton.tsx";
import {DashboardTag, DashboardTagLabel, DateSpan, spanText} from "../../../domain/dashboard/Dashboard.ts";
import {DashboardService} from "../../../services/dashboard/DashboardService.ts";
import {ChartCard} from "./ChartCard.tsx";
import {KpiCard} from "./KpiCard.tsx";

const KPI_GRID = "grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4";
// Una gráfica que quede sola en su fila la ocupa entera
const CHART_GRID = "grid gap-4 xl:grid-cols-2 xl:[&>*:last-child:nth-child(odd)]:col-span-2";

/** Las cifras y gráficas de un área en el rango elegido. */
export const DashboardSection = ({tag, span}: {tag: DashboardTag; span: DateSpan}) => {
    const query = useQuery({
        queryKey: queryKeys.dashboard.section(tag, span.from, span.to),
        queryFn: ({signal}) => DashboardService.instance.withSignal(signal).section(tag, span),
        placeholderData: keepPreviousData,
        // Las cifras cambian con cada cobro, lista o nota: al volver al inicio se piden de nuevo
        staleTime: 0,
        meta: {errorMessage: "No se pudo cargar el tablero."},
    });
    const data = query.data?.tag === tag ? query.data : undefined;

    if (query.isError && !data) {
        return <LoadError title={`No se pudo cargar ${DashboardTagLabel[tag].toLowerCase()}`} error={query.error} onRetry={() => void query.refetch()}/>;
    }
    if (!data) {
        return (
            <div className="space-y-4" role="status" aria-label="Cargando">
                <div className={KPI_GRID}>{[0, 1, 2, 3].map((index) => <Skeleton key={index} className="h-28 w-full"/>)}</div>
                <div className={CHART_GRID}>{[0, 1].map((index) => <Skeleton key={index} className="h-[360px] w-full"/>)}</div>
            </div>
        );
    }
    return (
        <div className="space-y-4" aria-busy={query.isFetching}>
            <p className="text-xs" style={{color: "var(--text-tertiary)"}}>
                {spanText(data)} · comparado con {spanText({from: data.previousFrom, to: data.previousTo})}
            </p>
            <div className={KPI_GRID}>{data.kpis.map((kpi) => <KpiCard key={kpi.code} kpi={kpi}/>)}</div>
            <div className={CHART_GRID}>{data.charts.map((chart) => <ChartCard key={chart.code} chart={chart}/>)}</div>
        </div>
    );
};
