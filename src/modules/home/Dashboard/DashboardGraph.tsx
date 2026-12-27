import {Bar, Doughnut, Line} from "react-chartjs-2";
import {ArcElement, BarElement, CategoryScale, Chart as ChartJS, Legend, LinearScale, LineElement, PointElement, Tooltip} from "chart.js";
import {bucketLabel, DashboardChart, formatAxis, formatFigure} from "../../../domain/dashboard/Dashboard.ts";

ChartJS.register(ArcElement, BarElement, CategoryScale, Legend, LinearScale, LineElement, PointElement, Tooltip);

/** El lienzo no entiende `var()`: los colores se leen del tema al dibujar. */
const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/** Gráfica de barras, líneas o dona. Se descarga aparte, solo cuando hay algo que dibujar. */
const DashboardGraph = ({chart}: {chart: DashboardChart}) => {
    const axis = {color: token("--text-secondary"), font: {size: 12, family: "Plus Jakarta Sans", weight: 600 as const}};
    const labels = chart.labels.map((label) => bucketLabel(label, chart.step));
    const palette = ["--success", "--info", "--accent", "--warning", "--danger", "--text-tertiary"].map(token);
    const legend = {display: chart.series.length > 1 || chart.type === "DOUGHNUT", position: "bottom" as const, labels: {boxWidth: 10, ...axis}};
    const tooltip = {
        callbacks: {
            label: ({dataset, raw, label}: {dataset: {label?: string}; raw: unknown; label: string}) =>
                `${chart.type === "DOUGHNUT" ? label : dataset.label}: ${formatFigure(raw as number | null, chart.unit)}`,
        },
    };

    if (chart.type === "DOUGHNUT") {
        return (
            <Doughnut
                data={{labels, datasets: chart.series.map((series) => ({label: series.name, data: series.values, backgroundColor: palette, borderColor: token("--surface"), borderWidth: 4}))}}
                options={{maintainAspectRatio: false, cutout: "68%", plugins: {legend, tooltip}}}
            />
        );
    }

    const scales = {
        y: {beginAtZero: true, ticks: {...axis, callback: (value: string | number) => formatAxis(Number(value))}, grid: {color: token("--border-soft")}},
        x: {ticks: {...axis, maxRotation: 0, autoSkipPadding: 12}, grid: {display: false}},
    };
    // Con dos series, la primera (lo esperado) va en gris para que destaque la segunda
    const colors = chart.series.length > 1 ? [token("--border-strong"), palette[0]] : [palette[2]];

    if (chart.type === "LINE") {
        return (
            <Line
                data={{
                    labels,
                    datasets: chart.series.map((series, index) => ({
                        label: series.name, data: series.values, borderColor: colors[index], backgroundColor: colors[index],
                        borderWidth: 2.5, pointRadius: series.values.length > 45 ? 0 : 3, tension: 0.25, spanGaps: true,
                    })),
                }}
                options={{maintainAspectRatio: false, interaction: {mode: "index", intersect: false}, plugins: {legend, tooltip}, scales}}
            />
        );
    }
    return (
        <Bar
            data={{labels, datasets: chart.series.map((series, index) => ({label: series.name, data: series.values, backgroundColor: colors[index], borderRadius: 8, maxBarThickness: 26}))}}
            options={{maintainAspectRatio: false, plugins: {legend, tooltip}, scales}}
        />
    );
};

export default DashboardGraph;
