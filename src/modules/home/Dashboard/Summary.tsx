import clsx from "clsx";
import {LoadError} from "../../../components/ui/feedback/LoadError.tsx";
import {SkeletonRows} from "../../../components/ui/Skeleton.tsx";
import {DashboardFilters, DashboardTag, spanText} from "../../../domain/dashboard/Dashboard.ts";
import {useDashboardFilters, useDashboardSection, useRange} from "./useDashboard.ts";
import {FinanceFollowUp} from "./FinanceFollowUp.tsx";
import {HeroCard} from "./HeroCard.tsx";
import {RangeFilter} from "./RangeFilter.tsx";
import {SummaryCharts} from "./SummaryCharts.tsx";

const HERO_GRID: Record<number, string> = {1: "grid-cols-1", 2: "grid-cols-2", 3: "grid-cols-2 lg:grid-cols-3", 4: "grid-cols-2 lg:grid-cols-4"};
// La primera gráfica es la principal y ocupa dos tercios
const MAIN_GRID = "grid gap-4 xl:grid-cols-3 xl:[&>div>*:first-child]:col-span-2";

const SummaryBoard = ({filters}: {filters: DashboardFilters}) => {
    const range = useRange(filters);
    const {span} = range;
    const has = (tag: DashboardTag) => filters.tags.includes(tag);
    // Las fechas con que se compara son las mismas en todas las áreas
    const {data} = useDashboardSection(filters.tags[0], span);
    const pair = has("enrollment") && has("academic");

    return (
        <div className="space-y-4">
            <div className="flex flex-col-reverse gap-2 lg:flex-row lg:items-center lg:justify-between">
                <p className="text-sm font-semibold" style={{color: "var(--text-secondary)"}}>
                    {spanText(span)}
                    {data && <span className="font-medium" style={{color: "var(--text-tertiary)"}}> · comparado con {spanText({from: data.previousFrom, to: data.previousTo})}</span>}
                </p>
                <RangeFilter preset={range.preset} span={span} choose={range.choose} pick={range.pick}/>
            </div>

            <div className={clsx("grid gap-3 sm:gap-4", HERO_GRID[filters.tags.length])}>
                {filters.tags.map((tag) => <HeroCard key={tag} tag={tag} span={span} search={range.search}/>)}
            </div>

            {has("finance") && (
                <div className={MAIN_GRID}><SummaryCharts tag="finance" span={span} codes={["finance.billed-collected", "finance.methods"]}/></div>
            )}
            {has("attendance") && (
                <div className={MAIN_GRID}><SummaryCharts tag="attendance" span={span} codes={["attendance.trend", "attendance.courses"]}/></div>
            )}
            {(has("enrollment") || has("academic")) && (
                <div className={clsx("grid gap-4", pair && "xl:grid-cols-2")}>
                    {has("enrollment") && <SummaryCharts tag="enrollment" span={span} codes={["enrollment.levels"]}/>}
                    {has("academic") && <SummaryCharts tag="academic" span={span} codes={["academic.courses"]}/>}
                </div>
            )}

            {has("finance") && <FinanceFollowUp/>}
        </div>
    );
};

/** Inicio: lo más importante de cada área en el rango elegido. */
export const Summary = () => {
    const filtersQuery = useDashboardFilters();
    const filters = filtersQuery.data;

    return (
        <>
            <h1 className="sr-only">Inicio</h1>
            {filtersQuery.isPending && <SkeletonRows rows={3}/>}
            {filtersQuery.isError && !filters && (
                <LoadError title="No se pudo cargar el inicio" error={filtersQuery.error} onRetry={() => void filtersQuery.refetch()}/>
            )}
            {filters && (filters.tags.length === 0
                ? <p className="text-sm" style={{color: "var(--text-secondary)"}}>Bienvenido. Usa el menú para ir a tus módulos.</p>
                : <SummaryBoard filters={filters}/>)}
        </>
    );
};
