import {useState} from "react";
import {Bar, Doughnut, Line} from "react-chartjs-2";
import {ArcElement, BarElement, CategoryScale, Chart as ChartJS, Filler, LinearScale, LineElement, Plugin, PointElement, Tooltip} from "chart.js";
import {bucketLabel, DashboardChart, formatAxis, formatFigure} from "../../../domain/dashboard/Dashboard.ts";

ChartJS.register(ArcElement, BarElement, CategoryScale, Filler, LinearScale, LineElement, PointElement, Tooltip);

const FONT = "Plus Jakarta Sans";

/** El color con transparencia, a partir de un token en hexadecimal. */
const tint = (hex: string, alpha: number) => `${hex}${Math.round(alpha * 255).toString(16).padStart(2, "0")}`;

/** Un degradado a lo alto (o a lo ancho) del área de dibujo. */
const fade = (color: string, from: number, to: number, horizontal = false) => ({chart}: {chart: ChartJS}) => {
    const area = chart.chartArea;
    if (!area) return tint(color, from);
    const gradient = horizontal
        ? chart.ctx.createLinearGradient(area.right, 0, area.left, 0)
        : chart.ctx.createLinearGradient(0, area.top, 0, area.bottom);
    gradient.addColorStop(0, tint(color, from));
    gradient.addColorStop(1, tint(color, to));
    return gradient;
};

/** La línea vertical que señala la fecha bajo el cursor. */
const crosshair = (color: string): Plugin<"line"> => ({
    id: "dashCrosshair",
    beforeDatasetsDraw: (chart) => {
        const active = chart.tooltip?.getActiveElements()[0];
        if (!active) return;
        const {ctx, chartArea} = chart;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(active.element.x, chartArea.top);
        ctx.lineTo(active.element.x, chartArea.bottom);
        ctx.strokeStyle = color;
        ctx.stroke();
        ctx.restore();
    },
});

/** El lienzo no entiende `var()`: los colores se leen del elemento que lo contiene, con el tono de su área. */
const Graph = ({chart, host}: {chart: DashboardChart; host: HTMLElement}) => {
    const style = getComputedStyle(host);
    const token = (name: string) => style.getPropertyValue(name).trim();
    const labels = chart.labels.map((label) => bucketLabel(label, chart.step));
    const palette = [1, 2, 3, 4, 5, 6].map((index) => token(`--chart-${index}`));
    const colors = chart.series.length > 1 ? palette : [token("--accent")];
    const axis = {color: token("--text-tertiary"), font: {size: 11, family: FONT, weight: 600 as const}};
    const animation = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? false as const : {duration: 700, easing: "easeOutQuart" as const};
    const tooltip = {
        backgroundColor: token("--surface"), borderColor: token("--border-strong"), borderWidth: 1,
        titleColor: token("--text-primary"), bodyColor: token("--text-secondary"), padding: 12, cornerRadius: 12,
        usePointStyle: true, boxPadding: 6, titleFont: {family: FONT, weight: 800 as const}, bodyFont: {family: FONT, weight: 600 as const},
        callbacks: {
            labelColor: ({datasetIndex, dataIndex}: {datasetIndex: number; dataIndex: number}) => {
                const color = chart.type === "DOUGHNUT" ? palette[dataIndex] : colors[datasetIndex];
                return {borderColor: color, backgroundColor: color};
            },
            label: ({dataset, raw, label}: {dataset: {label?: string}; raw: unknown; label: string}) =>
                ` ${chart.type === "DOUGHNUT" ? label : dataset.label}: ${formatFigure(raw as number | null, chart.unit)}`,
        },
    };

    if (chart.type === "DOUGHNUT") {
        return (
            <Doughnut
                data={{labels, datasets: chart.series.map((series) => ({
                    label: series.name, data: series.values, backgroundColor: palette, borderWidth: 0, spacing: 3, borderRadius: 6, hoverOffset: 8,
                }))}}
                options={{maintainAspectRatio: false, cutout: "74%", layout: {padding: 6}, animation, plugins: {tooltip}}}
            />
        );
    }

    const values = chart.series.flatMap((series) => series.values).filter((value): value is number => value !== null);
    const grid = {color: token("--border-soft")};
    const figures = {grid, border: {display: false}, ticks: {...axis, maxTicksLimit: 5, callback: (value: string | number) => formatAxis(Number(value))}};
    const names = {grid: {display: false}, border: {display: false}, ticks: {...axis, maxRotation: 0, autoSkipPadding: 12}};

    // Una sola fecha no traza una línea
    if (chart.type === "LINE" && chart.labels.length > 1) {
        // Un porcentaje alto y estable se ve mejor sin arrancar el eje en cero
        const floor = chart.unit === "PERCENT" ? Math.max(0, Math.floor((Math.min(...values) - 15) / 10) * 10) : 0;
        return (
            <Line
                data={{labels, datasets: chart.series.map((series, index) => ({
                    label: series.name, data: series.values, borderColor: colors[index], backgroundColor: fade(colors[index], 0.35, 0),
                    fill: true, borderWidth: 3, cubicInterpolationMode: "monotone" as const, spanGaps: true,
                    pointRadius: series.values.length > 14 ? 0 : 4, pointHoverRadius: 6, pointBorderWidth: 2.5,
                    pointBackgroundColor: token("--surface"), pointBorderColor: colors[index], pointHoverBackgroundColor: colors[index],
                }))}}
                plugins={[crosshair(token("--border-strong"))]}
                options={{
                    maintainAspectRatio: false, animation, interaction: {mode: "index", intersect: false}, plugins: {tooltip},
                    scales: {x: names, y: {...figures, min: floor, suggestedMax: chart.unit === "PERCENT" ? 100 : undefined}},
                }}
            />
        );
    }

    // Los repartos van tumbados: los nombres de niveles y períodos se leen enteros
    const horizontal = chart.step === null && !chart.upright;
    return (
        <Bar
            data={{labels, datasets: chart.series.map((series, index) => ({
                label: series.name, data: series.values, backgroundColor: fade(colors[index], 1, 0.55, horizontal),
                hoverBackgroundColor: colors[index], borderRadius: 8, maxBarThickness: horizontal ? 22 : 28, categoryPercentage: 0.7,
            }))}}
            options={{
                maintainAspectRatio: false, animation, indexAxis: horizontal ? "y" : "x", plugins: {tooltip},
                interaction: {mode: "index", intersect: false, axis: horizontal ? "y" : "x"},
                scales: horizontal ? {x: {...figures, beginAtZero: true}, y: names} : {x: names, y: {...figures, beginAtZero: true}},
            }}
        />
    );
};

/** Gráfica de áreas, barras o dona. Se descarga aparte, solo cuando hay algo que dibujar. */
const DashboardGraph = ({chart}: {chart: DashboardChart}) => {
    const [host, setHost] = useState<HTMLDivElement | null>(null);
    return <div ref={setHost} className="relative h-full w-full">{host && <Graph chart={chart} host={host}/>}</div>;
};

export default DashboardGraph;
