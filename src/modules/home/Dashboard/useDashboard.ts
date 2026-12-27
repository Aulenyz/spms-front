import {useState} from "react";
import {useSearchParams} from "react-router-dom";
import {keepPreviousData, useQuery} from "@tanstack/react-query";
import {queryKeys} from "../../../app/query/queryKeys.ts";
import {DashboardFilters, DashboardTag, DateSpan, defaultPeriod, presetSpan, rangeOptions, RangePreset} from "../../../domain/dashboard/Dashboard.ts";
import {DashboardService} from "../../../services/dashboard/DashboardService.ts";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export const useDashboardFilters = (enabled = true) => useQuery({
    queryKey: queryKeys.dashboard.filters,
    queryFn: ({signal}) => DashboardService.instance.withSignal(signal).filters(),
    enabled,
    meta: {errorMessage: "No se pudo cargar el tablero."},
});

/** Las cifras de un área; `data` solo trae las del área pedida. */
export const useDashboardSection = (tag: DashboardTag, span: DateSpan) => {
    const query = useQuery({
        queryKey: queryKeys.dashboard.section(tag, span.from, span.to),
        queryFn: ({signal}) => DashboardService.instance.withSignal(signal).section(tag, span),
        placeholderData: keepPreviousData,
        // Las cifras cambian con cada cobro, lista o nota: al volver a la pantalla se piden de nuevo
        staleTime: 0,
        meta: {errorMessage: "No se pudo cargar el tablero."},
    });
    return {query, data: query.data?.tag === tag ? query.data : undefined};
};

/** El rango elegido, guardado en la URL para volver a él y para pasarlo entre pantallas. */
export const useRange = (filters: DashboardFilters) => {
    const [params, setParams] = useSearchParams();
    const periods = filters.periods ?? [];
    const [from, to] = [params.get("desde") ?? "", params.get("hasta") ?? ""];
    const dates: DateSpan | null = ISO_DATE.test(from) && ISO_DATE.test(to) && from <= to ? {from, to} : null;
    // El período escolar es un filtro aparte de los atajos; sin nada elegido la pantalla abre en él
    const period = defaultPeriod(periods, filters.today);
    const asked = params.get("rango");
    const chosen: RangePreset | undefined = asked === "period" && periods.length > 0 && dates ? "period"
        : rangeOptions.find((option) => option.value === asked)?.value;
    const preset: RangePreset = chosen ?? (period ? "period" : "week");
    const span = presetSpan(preset, filters.today, chosen ? dates : period);
    // Al pasar a "Personalizado" el calendario parte del rango que se estaba viendo
    const [picked, setPicked] = useState<DateSpan | null>(preset === "custom" ? dates : null);

    const set = (values: Record<string, string>) => setParams((current) => {
        const next = new URLSearchParams(current);
        Object.entries(values).forEach(([key, value]) => next.set(key, value));
        return next;
    }, {replace: true});

    const choose = (value: RangePreset) => {
        const start = picked ?? span;
        set(value === "custom" ? {rango: value, desde: start.from, hasta: start.to} : {rango: value});
    };

    const pick = (value: DateSpan) => {
        setPicked(value);
        set({desde: value.from, hasta: value.to});
    };

    /** Un período escolar pone sus fechas; sin él se vuelve a la semana. */
    const choosePeriod = (value: DateSpan | null) =>
        set(value ? {rango: "period", desde: value.from, hasta: value.to} : {rango: "week"});

    /** Los parámetros del rango, para enlazar otra pantalla con las mismas fechas. */
    const search = preset === "custom" || preset === "period" ? `rango=${preset}&desde=${span.from}&hasta=${span.to}` : `rango=${preset}`;

    return {preset, span, periods, choose, pick, choosePeriod, set, search, params};
};
