import {useState} from "react";
import {useSearchParams} from "react-router-dom";
import {useQuery} from "@tanstack/react-query";
import {PageHeader} from "../../../components/ui/layout/PageHeader.tsx";
import {Tabs} from "../../../components/ui/Tabs.tsx";
import {FilterBar, FilterDropdown} from "../../../components/ui/data/FilterBar.tsx";
import {DateRangePicker} from "../../../components/io/DateRangePicker.tsx";
import {LoadError} from "../../../components/ui/feedback/LoadError.tsx";
import {SkeletonRows} from "../../../components/ui/Skeleton.tsx";
import {queryKeys} from "../../../app/query/queryKeys.ts";
import {
    DashboardFilters,
    DashboardTag,
    DashboardTagLabel,
    DateSpan,
    fromIsoDate,
    presetOptions,
    presetSpan,
    RangePreset,
    toIsoDate,
} from "../../../domain/dashboard/Dashboard.ts";
import {DashboardService} from "../../../services/dashboard/DashboardService.ts";
import {DashboardSection} from "./DashboardSection.tsx";
import {FinanceFollowUp} from "./FinanceFollowUp.tsx";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Las pestañas por área y el filtro de fechas. La elección queda en la URL para volver a ella. */
const DashboardBoard = ({filters}: { filters: DashboardFilters }) => {
    const [params, setParams] = useSearchParams();
    const options = presetOptions(filters);
    const preset = options.find((option) => option.value === params.get("rango"))?.value ?? "month";
    const tag = filters.tags.find((value) => value === params.get("seccion")) ?? filters.tags[0];
    const [from, to] = [params.get("desde") ?? "", params.get("hasta") ?? ""];
    const custom: DateSpan | null = ISO_DATE.test(from) && ISO_DATE.test(to) && from <= to ? {from, to} : null;
    const span = presetSpan(preset, filters, custom);
    // Al pasar a "Personalizado" el calendario parte del rango que se estaba viendo
    const [picked, setPicked] = useState<DateSpan | null>(custom);

    const set = (values: Record<string, string>) => setParams((current) => {
        const next = new URLSearchParams(current);
        Object.entries(values).forEach(([key, value]) => next.set(key, value));
        return next;
    }, {replace: true});

    const choose = (value: RangePreset) => {
        const start = picked ?? span;
        set(value === "custom" ? {rango: value, desde: start.from, hasta: start.to} : {rango: value});
    };

    return (
        <Tabs value={tag} onValueChange={(value: string) => set({seccion: value})}>
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <Tabs.List aria-label="Secciones del tablero" className="grid grid-cols-2 sm:inline-flex">
                    {filters.tags.map((value: DashboardTag) => (
                        <Tabs.Trigger key={value} value={value} className="justify-center">{DashboardTagLabel[value]}</Tabs.Trigger>
                    ))}
                </Tabs.List>
                <FilterBar>
                    <FilterDropdown text="Rango de fechas" wide value={preset} options={options} onChange={choose}/>
                    {preset === "custom" && (
                        <DateRangePicker className="w-full sm:w-[250px]" start={fromIsoDate(span.from)} end={fromIsoDate(span.to)}
                                         onChange={(start, end) => {
                                             const value = {from: toIsoDate(start), to: toIsoDate(end)};
                                             setPicked(value);
                                             set({desde: value.from, hasta: value.to});
                                         }}/>
                    )}
                </FilterBar>
            </div>
            <Tabs.Content value={tag} className="space-y-6">
                <DashboardSection tag={tag} span={span}/>
                {tag === "finance" && <FinanceFollowUp/>}
            </Tabs.Content>
        </Tabs>
    );
};

/** Panel general: indicadores por área de la organización en un rango de fechas. */
export const Dashboard = () => {
    const filtersQuery = useQuery({
        queryKey: queryKeys.dashboard.filters,
        queryFn: ({signal}) => DashboardService.instance.withSignal(signal).filters(),
        meta: {errorMessage: "No se pudo cargar el tablero."},
    });
    const filters = filtersQuery.data;

    return (
        <div className="space-y-6">
            <PageHeader title="Panel general"
                        description={filters && filters.tags.length === 0
                            ? "Bienvenido. Usa el menú para ir a tus módulos."
                            : "Cómo va el colegio en las fechas que elijas."}/>
            {filtersQuery.isPending && <SkeletonRows rows={3}/>}
            {filtersQuery.isError && !filters && (
                <LoadError title="No se pudo cargar el tablero" error={filtersQuery.error} onRetry={() => void filtersQuery.refetch()}/>
            )}
            {filters && filters.tags.length > 0 && <DashboardBoard filters={filters}/>}
        </div>
    );
};
