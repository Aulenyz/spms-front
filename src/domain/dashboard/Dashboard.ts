import {money} from "../billing/Invoice.ts";

export type DashboardTag = "finance" | "enrollment" | "attendance" | "academic";

export const DashboardTagLabel: Record<DashboardTag, string> = {
    finance: "Finanzas",
    enrollment: "Inscripciones",
    attendance: "Asistencia",
    academic: "Académico",
};

export type DateSpan = {from: string; to: string};
export type NamedSpan = DateSpan & {name: string};

export type DashboardFilters = {
    tags: DashboardTag[];
    today: string;
    schoolYear: NamedSpan | null;
    evaluationPeriod: NamedSpan | null;
};

export type DashboardUnit = "COUNT" | "MONEY" | "PERCENT" | "SCORE";

export type DashboardKpi = {code: string; name: string; unit: DashboardUnit; value: number | null; previous: number | null};

export type DashboardChart = {
    code: string;
    title: string;
    type: "BAR" | "LINE" | "DOUGHNUT" | "RANKING";
    unit: DashboardUnit;
    /** Ancho de cada punto en las gráficas en el tiempo; `null` en las que reparten un total. */
    step: "day" | "week" | "month" | null;
    labels: string[];
    series: {name: string; values: (number | null)[]}[];
};

export type DashboardData = DateSpan & {
    tag: DashboardTag;
    previousFrom: string;
    previousTo: string;
    kpis: DashboardKpi[];
    charts: DashboardChart[];
};

export type RangePreset = "month" | "previousMonth" | "last2" | "last3" | "period" | "schoolYear" | "custom";

const two = (value: number) => String(value).padStart(2, "0");
export const toIsoDate = (date: Date) => `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
export const fromIsoDate = (value: string) => new Date(`${value}T00:00:00`);

export const presetOptions = (filters: DashboardFilters): {value: RangePreset; description: string}[] => [
    {value: "month", description: "Este mes"},
    {value: "previousMonth", description: "Mes anterior"},
    {value: "last2", description: "Últimos 2 meses"},
    {value: "last3", description: "Últimos 3 meses"},
    ...(filters.evaluationPeriod ? [{value: "period" as const, description: `Período actual (${filters.evaluationPeriod.name})`}] : []),
    ...(filters.schoolYear ? [{value: "schoolYear" as const, description: `Año escolar ${filters.schoolYear.name}`}] : []),
    {value: "custom", description: "Personalizado"},
];

/** Las fechas de un atajo. Los que no se pueden resolver (sin período o rango a medias) dan el mes en curso. */
export const presetSpan = (preset: RangePreset, filters: DashboardFilters, custom: DateSpan | null): DateSpan => {
    const today = fromIsoDate(filters.today);
    const firstOfMonth = (monthsBack: number) => toIsoDate(new Date(today.getFullYear(), today.getMonth() - monthsBack, 1));
    const currentMonth = {from: firstOfMonth(0), to: filters.today};
    switch (preset) {
        case "previousMonth":
            return {from: firstOfMonth(1), to: toIsoDate(new Date(today.getFullYear(), today.getMonth(), 0))};
        case "last2":
            return {from: firstOfMonth(1), to: filters.today};
        case "last3":
            return {from: firstOfMonth(2), to: filters.today};
        case "period":
            return filters.evaluationPeriod ?? currentMonth;
        case "schoolYear":
            return filters.schoolYear ?? currentMonth;
        case "custom":
            return custom ?? currentMonth;
        default:
            return currentMonth;
    }
};

const count = new Intl.NumberFormat("es-DO", {maximumFractionDigits: 0});
const decimal = new Intl.NumberFormat("es-DO", {maximumFractionDigits: 1});
const compact = new Intl.NumberFormat("es-DO", {notation: "compact", maximumFractionDigits: 1});

export const formatFigure = (value: number | null, unit: DashboardUnit) => {
    if (value === null || value === undefined) return "—";
    if (unit === "MONEY") return money.format(value);
    if (unit === "PERCENT") return `${decimal.format(value)} %`;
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
