import {Skeleton} from "../../../components/ui/Skeleton.tsx";
import {DashboardTag, DateSpan} from "../../../domain/dashboard/Dashboard.ts";
import {DashboardArea} from "../../../domain/dashboard/areas.ts";
import {ChartCard} from "./ChartCard.tsx";
import {useDashboardSection} from "./useDashboard.ts";

/** Las gráficas principales de un área. Sus tarjetas son hijas de la rejilla que las contiene. */
export const SummaryCharts = ({tag, span, codes}: {tag: DashboardTag; span: DateSpan; codes: string[]}) => {
    const {query, data} = useDashboardSection(tag, span);
    // El error del área ya lo explica su tarjeta de resumen
    if (query.isError && !data) return null;
    return (
        <div className="contents" data-tone={DashboardArea[tag].tone}>
            {codes.map((code) => {
                const chart = data?.charts.find((value) => value.code === code);
                return chart ? <ChartCard key={code} chart={chart}/> : <Skeleton key={code} className="h-[360px] w-full"/>;
            })}
        </div>
    );
};
