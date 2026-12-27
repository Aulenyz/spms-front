import {money} from "../billing/Invoice.ts";

export type DashboardTag = "finance" | "enrollment" | "attendance" | "academic";

export const DashboardTagLabel: Record<DashboardTag, string> = {
    finance: "Finanzas",
    enrollment: "Inscripciones",
    attendance: "Asistencia",
    academic: "Académico",
};

export type DateSpan = {from: string; to: string};

export type PeriodRange = DateSpan & {name: string};

/** Un año escolar con sus períodos de evaluación. */
export type SchoolYear = PeriodRange & {current: boolean; evaluations: PeriodRange[]};

export type DashboardFilters = {
    tags: DashboardTag[];
    today: string;
    periods?: SchoolYear[];
};

export type DashboardUnit = "COUNT" | "MONEY" | "PERCENT" | "SCORE" | "NUMBER";

export type DashboardKpi = {code: string; name: string; unit: DashboardUnit; value: number | null; previous: number | null};

export type DashboardChart = {
    code: string;
    title: string;
    type: "BAR" | "LINE" | "DOUGHNUT" | "RANKING";
    unit: DashboardUnit;
    /** Ancho de cada punto en las gráficas en el tiempo; `null` en las que reparten un total. */
    step: "day" | "week" | "month" | null;
    /** Barras de pie aunque las etiquetas no sean fechas: ya vienen escritas como tales. */
    upright?: boolean;
    labels: string[];
    /** `total` es la cifra de la serie entera cuando la trae el servidor. */
    series: {name: string; values: (number | null)[]; total?: number | null}[];
};

export type DashboardData = DateSpan & {
    tag: DashboardTag;
    previousFrom: string;
    previousTo: string;
    kpis: DashboardKpi[];
    charts: DashboardChart[];
};

export type RangePreset = "today" | "yesterday" | "week" | "period" | "custom";

const two = (value: number) => String(value).padStart(2, "0");
export const toIsoDate = (date: Date) => `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
export const fromIsoDate = (value: string) => new Date(`${value}T00:00:00`);

export const rangeOptions: {value: RangePreset; label: string}[] = [
    {value: "today", label: "Hoy"},
    {value: "yesterday", label: "Ayer"},
    {value: "week", label: "Semana"},
    {value: "custom", label: "Personalizado"},
];

/** El período de evaluación en curso o, si hoy no cae en ninguno, el último que empezó; sin períodos, el año escolar. */
export const defaultPeriod = (years: SchoolYear[], today: string): DateSpan | null => {
    const year = years.find((value) => value.current) ?? years[0];
    if (!year) return null;
    const started = year.evaluations.length === 0 ? [] : years.flatMap((value) => value.evaluations)
        .filter((period) => period.from <= today).sort((a, b) => b.from.localeCompare(a.from));
    const {from, to} = started.find((period) => today <= period.to) ?? started[0] ?? year;
    return {from, to};
};

/**
 * Las fechas de un atajo; la semana va del lunes a hoy. `custom` son las del período escolar elegido o las de
 * "Personalizado"; sin ellas se muestra la semana.
 */
export const presetSpan = (preset: RangePreset, today: string, custom: DateSpan | null): DateSpan => {
    const date = fromIsoDate(today);
    const daysBack = (days: number) => toIsoDate(new Date(date.getFullYear(), date.getMonth(), date.getDate() - days));
    const week = {from: daysBack((date.getDay() + 6) % 7), to: today};
    switch (preset) {
        case "today":
            return {from: today, to: today};
        case "yesterday":
            return {from: daysBack(1), to: daysBack(1)};
        case "period":
        case "custom":
            return custom ?? week;
        default:
            return week;
    }
};

const count = new Intl.NumberFormat("es-DO", {maximumFractionDigits: 0});
const decimal = new Intl.NumberFormat("es-DO", {maximumFractionDigits: 1});
const exact = new Intl.NumberFormat("es-DO", {maximumFractionDigits: 2});
const compact = new Intl.NumberFormat("es-DO", {notation: "compact", maximumFractionDigits: 1});

export const formatFigure = (value: number | null, unit: DashboardUnit) => {
    if (value === null || value === undefined) return "—";
    if (unit === "MONEY") return money.format(value);
    if (unit === "PERCENT") return `${decimal.format(value)} %`;
    if (unit === "NUMBER") return exact.format(value);
    return unit === "SCORE" ? decimal.format(value) : count.format(value);
};

const wholeMoney = new Intl.NumberFormat("es-DO", {style: "currency", currency: "DOP", maximumFractionDigits: 0, minimumFractionDigits: 0});
const compactMoney = new Intl.NumberFormat("es-DO", {style: "currency", currency: "DOP", notation: "compact", maximumFractionDigits: 1, minimumFractionDigits: 0});

/** Para las tarjetas: sin centavos y, desde diez millones, abreviada, de modo que quepa en una línea. */
export const formatHeadline = (value: number | null, unit: DashboardUnit) => {
    if (unit !== "MONEY" || value === null) return formatFigure(value, unit);
    return (Math.abs(value) >= 10_000_000 ? compactMoney : wholeMoney).format(value);
};

/** Para los ejes, donde no caben las cifras completas. */
export const formatAxis = (value: number) => compact.format(value);

/** Indicadores en los que subir es malo; los neutros no se califican. */
const LOWER_IS_BETTER = new Set(["finance.receivable", "finance.overdue", "enrollment.withdrawn", "enrollment.pending",
    "attendance.absent", "attendance.late", "academic.below"]);
const NEUTRAL = new Set(["attendance.sessions", "academic.graded"]);

export type Change = {direction: "up" | "down" | "same"; verdict: "better" | "worse" | "neutral"; text: string};

/** Cómo cambió un indicador respecto al rango anterior; `null` cuando no hay con qué comparar. */
export const changeOf = (kpi: DashboardKpi): Change | null => {
    const {value, previous, unit, code} = kpi;
    if (value === null || previous === null) return null;
    const difference = value - previous;
    if (difference === 0) return {direction: "same", verdict: "neutral", text: "Sin cambios"};
    const direction = difference > 0 ? "up" : "down";
    const verdict = NEUTRAL.has(code) ? "neutral" : (direction === "up") !== LOWER_IS_BETTER.has(code) ? "better" : "worse";
    const sign = difference > 0 ? "+" : "−";
    const amount = Math.abs(difference);
    if (unit === "PERCENT" || unit === "SCORE") return {direction, verdict, text: `${sign}${decimal.format(amount)} puntos`};
    if (previous === 0) return {direction, verdict, text: `${sign}${formatFigure(amount, unit)}`};
    return {direction, verdict, text: `${sign}${decimal.format((amount / Math.abs(previous)) * 100)} %`};
};

const shortDate = (value: string) => fromIsoDate(value).toLocaleDateString("es-DO", {day: "numeric", month: "short", year: "numeric"});
export const spanText = ({from, to}: DateSpan) => from === to ? shortDate(from) : `${shortDate(from)} – ${shortDate(to)}`;

/** La etiqueta de un punto en el tiempo (su primer día) según el ancho de los puntos. */
export const bucketLabel = (label: string, step: DashboardChart["step"]) => {
    if (!step) return label;
    const date = fromIsoDate(label);
    return step === "month"
        ? date.toLocaleDateString("es-DO", {month: "short", year: "2-digit"})
        : date.toLocaleDateString("es-DO", {day: "numeric", month: "short"});
};

export const hasData = (chart: DashboardChart) => chart.series.some((series) => series.values.some((value) => !!value));
