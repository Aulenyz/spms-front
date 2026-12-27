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
    // Sin años escolares no hay períodos que ofrecer
    const options = rangeOptions.filter((option) => option.value !== "period" || periods.length > 0);
    const preset: RangePreset = options.find((option) => option.value === params.get("rango"))?.value ?? "week";
    const [from, to] = [params.get("desde") ?? "", params.get("hasta") ?? ""];
    const dates: DateSpan | null = ISO_DATE.test(from) && ISO_DATE.test(to) && from <= to ? {from, to} : null;
    const period = defaultPeriod(periods, filters.today);
    const span = presetSpan(preset, filters.today, dates ?? (preset === "period" ? period : null));
    // Al pasar a "Personalizado" el calendario parte del rango que se estaba viendo
    const [picked, setPicked] = useState<DateSpan | null>(preset === "custom" ? dates : null);

    const set = (values: Record<string, string>) => setParams((current) => {
        const next = new URLSearchParams(current);
        Object.entries(values).forEach(([key, value]) => next.set(key, value));
        return next;
    }, {replace: true});

    const choose = (value: RangePreset) => {
        const start = value === "period" ? period ?? span : picked ?? span;
        set(value === "custom" || value === "period" ? {rango: value, desde: start.from, hasta: start.to} : {rango: value});
    };

    const pick = (value: DateSpan) => {
        setPicked(value);
        set({desde: value.from, hasta: value.to});
    };

    const choosePeriod = (value: DateSpan) => set({desde: value.from, hasta: value.to});

    /** Los parámetros del rango, para enlazar otra pantalla con las mismas fechas. */
    const search = preset === "custom" || preset === "period" ? `rango=${preset}&desde=${span.from}&hasta=${span.to}` : `rango=${preset}`;

    return {preset, span, options, periods, choose, pick, choosePeriod, set, search, params};
};
