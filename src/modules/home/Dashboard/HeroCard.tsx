import {Link} from "react-router-dom";
import {LoadError} from "../../../components/ui/feedback/LoadError.tsx";
import {Skeleton} from "../../../components/ui/Skeleton.tsx";
import {DashboardTag, DashboardTagLabel, DateSpan, formatFigure, formatHeadline} from "../../../domain/dashboard/Dashboard.ts";
import {DashboardArea} from "../../../domain/dashboard/areas.ts";
import {useDashboardSection} from "./useDashboard.ts";
import {ChangePill} from "./ChangePill.tsx";
import {Sparkline} from "./Sparkline.tsx";

/** La cifra que resume un área, sobre su color, con su evolución y el enlace al detalle. */
export const HeroCard = ({tag, span, search}: {tag: DashboardTag; span: DateSpan; search: string}) => {
    const area = DashboardArea[tag];
    const {query, data} = useDashboardSection(tag, span);

    if (query.isError && !data) {
        return <LoadError title={`No se pudo cargar ${DashboardTagLabel[tag].toLowerCase()}`} error={query.error} onRetry={() => void query.refetch()}/>;
    }
    if (!data) {
        return <Skeleton className="h-44 w-full"/>;
    }
    const headline = data.kpis.find((kpi) => kpi.code === area.headline);
    const companion = data.kpis.find((kpi) => kpi.code === area.companion);
    const trend = data.charts.find((chart) => chart.code === area.trend?.chart)?.series.find((series) => series.name === area.trend?.series);

    return (
        <Link to={`/dashboard?seccion=${tag}&${search}`} data-tone={area.tone} aria-busy={query.isFetching} className="dash-hero">
            <div className="flex items-center justify-between gap-2">
                <span className="dash-hero-icon" aria-hidden="true"><i className={`fa ${area.icon}`}/></span>
                {headline && <ChangePill kpi={headline} onColor/>}
            </div>
            {headline && (
                <div className="min-w-0">
                    <h2 className="text-xs font-semibold sm:text-sm">{headline.name}</h2>
                    <p className="break-words text-xl font-extrabold tracking-tight sm:text-3xl lg:text-2xl 2xl:text-3xl" title={formatFigure(headline.value, headline.unit)}>
                        {formatHeadline(headline.value, headline.unit)}
                    </p>
                </div>
            )}
            <div className="h-10">{trend && <Sparkline values={trend.values}/>}</div>
            {companion && (
                <p className="flex flex-wrap items-baseline justify-between gap-x-2 border-t border-white/20 pt-2 text-xs">
                    <span>{companion.name}</span>
                    <strong className="text-sm">{formatHeadline(companion.value, companion.unit)}</strong>
                </p>
            )}
        </Link>
    );
};
