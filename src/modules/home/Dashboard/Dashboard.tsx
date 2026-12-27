import {Tabs} from "../../../components/ui/Tabs.tsx";
import {LoadError} from "../../../components/ui/feedback/LoadError.tsx";
import {SkeletonRows} from "../../../components/ui/Skeleton.tsx";
import {DashboardFilters, DashboardTag, DashboardTagLabel} from "../../../domain/dashboard/Dashboard.ts";
import {useDashboardFilters, useRange} from "./useDashboard.ts";
import {DashboardSection} from "./DashboardSection.tsx";
import {RangeFilter} from "./RangeFilter.tsx";

/** Las pestañas por área y el filtro de fechas. La elección queda en la URL para volver a ella. */
const DashboardBoard = ({filters}: {filters: DashboardFilters}) => {
    const range = useRange(filters);
    const tag = filters.tags.find((value) => value === range.params.get("seccion")) ?? filters.tags[0];

    return (
        <Tabs value={tag} onValueChange={(value: string) => range.set({seccion: value})}>
            {/* Si el rango no cabe junto a las pestañas, baja entero a otra línea */}
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                <Tabs.List aria-label="Secciones del dashboard" className="grid grid-cols-2 sm:inline-flex sm:shrink-0 sm:flex-nowrap">
                    {filters.tags.map((value: DashboardTag) => (
                        <Tabs.Trigger key={value} value={value} className="justify-center">{DashboardTagLabel[value]}</Tabs.Trigger>
                    ))}
                </Tabs.List>
                <RangeFilter preset={range.preset} span={range.span} choose={range.choose} pick={range.pick}/>
            </div>
            <Tabs.Content value={tag}>
                <DashboardSection tag={tag} span={range.span}/>
            </Tabs.Content>
        </Tabs>
    );
};

/** Dashboard: todas las cifras y gráficas, área por área, en el rango elegido. */
export const Dashboard = () => {
    const filtersQuery = useDashboardFilters();
    const filters = filtersQuery.data;

    return (
        <>
            <h1 className="sr-only">Dashboard</h1>
            {filtersQuery.isPending && <SkeletonRows rows={3}/>}
            {filtersQuery.isError && !filters && (
                <LoadError title="No se pudo cargar el dashboard" error={filtersQuery.error} onRetry={() => void filtersQuery.refetch()}/>
            )}
            {filters && filters.tags.length > 0 && <DashboardBoard filters={filters}/>}
        </>
    );
};
