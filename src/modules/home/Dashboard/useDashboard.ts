import {useState} from "react";
import {useSearchParams} from "react-router-dom";
import {keepPreviousData, useQuery} from "@tanstack/react-query";
import {queryKeys} from "../../../app/query/queryKeys.ts";
import {DashboardFilters, DashboardTag, DateSpan, presetSpan, rangeOptions, RangePreset} from "../../../domain/dashboard/Dashboard.ts";
import {DashboardService} from "../../../services/dashboard/DashboardService.ts";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export const useDashboardFilters = () => useQuery({
    queryKey: queryKeys.dashboard.filters,
    queryFn: ({signal}) => DashboardService.instance.withSignal(signal).filters(),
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
    const preset: RangePreset = rangeOptions.find((option) => option.value === params.get("rango"))?.value ?? "week";
    const [from, to] = [params.get("desde") ?? "", params.get("hasta") ?? ""];
    const custom: DateSpan | null = ISO_DATE.test(from) && ISO_DATE.test(to) && from <= to ? {from, to} : null;
    const span = presetSpan(preset, filters.today, custom);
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

    const pick = (value: DateSpan) => {
        setPicked(value);
        set({desde: value.from, hasta: value.to});
    };

    /** Los parámetros del rango, para enlazar otra pantalla con las mismas fechas. */
    const search = preset === "custom" ? `rango=custom&desde=${span.from}&hasta=${span.to}` : `rango=${preset}`;

    return {preset, span, choose, pick, set, search, params};
};
