import {ReactNode} from "react";
import {AssistantChart} from "../../services/assistant/AssistantService.ts";

const COLORS = ["#4f46e5", "#0f766e", "#b45309", "#be185d", "#0369a1", "#7c3aed", "#047857", "#be123c"];
const number = new Intl.NumberFormat("es-DO", {maximumFractionDigits: 2});
const color = (index: number) => COLORS[index % COLORS.length];
const figure = (value: number | null) => value === null ? "—" : number.format(value);

const Legend = ({names}: {names: string[]}) => names.length < 2 ? null : (
    <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs" style={{color: "var(--text-secondary)"}}>
        {names.map((name, index) => (
            <li key={name} className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{background: color(index)}} aria-hidden="true"/>{name}
            </li>
        ))}
    </ul>
);

/** Barras horizontales: se leen bien con muchas categorías y etiquetas largas. */
const Bars = ({chart}: {chart: AssistantChart}) => {
    const max = Math.max(...chart.series.flatMap((series) => series.values.map((value) => value ?? 0)), 0) || 1;
    return (
        <div className="space-y-2">
            {chart.labels.map((label, row) => (
                <div key={row} className="grid grid-cols-[minmax(0,34%)_1fr] items-center gap-2 text-xs">
                    <span className="truncate text-right" style={{color: "var(--text-secondary)"}} title={label}>{label}</span>
                    <div className="space-y-0.5">
                        {chart.series.map((series, index) => (
                            <div key={series.name} className="flex items-center gap-1.5">
                                <div className="h-3.5 rounded-sm" style={{width: `${Math.max(((series.values[row] ?? 0) / max) * 100, 1)}%`, background: color(index)}}/>
                                <span className="shrink-0 tabular-nums" style={{color: "var(--text-primary)"}}>{figure(series.values[row])}</span>
                            </div>
                        ))}
                    </div>
                </div>
            ))}
        </div>
    );
};

const Lines = ({chart}: {chart: AssistantChart}) => {
    const width = 360, height = 170, left = 44, right = 10, top = 10, bottom = 28;
    const values = chart.series.flatMap((series) => series.values.map((value) => value ?? 0));
    const max = Math.max(...values, 0) || 1;
    const min = Math.min(...values, 0);
    const span = max - min || 1;
    const x = (index: number) => left + (chart.labels.length === 1 ? (width - left - right) / 2 : (index / (chart.labels.length - 1)) * (width - left - right));
    const y = (value: number) => top + (1 - (value - min) / span) * (height - top - bottom);
    const step = Math.ceil(chart.labels.length / 6);
    return (
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full" aria-hidden="true">
            {[0, 0.5, 1].map((tick) => {
                const value = min + span * tick;
                return (
                    <g key={tick}>
                        <line x1={left} x2={width - right} y1={y(value)} y2={y(value)} stroke="var(--border-soft)"/>
                        <text x={left - 4} y={y(value) + 3} textAnchor="end" fontSize="9" fill="var(--text-tertiary)">{number.format(value)}</text>
                    </g>
                );
            })}
            {chart.labels.map((label, index) => index % step === 0 && (
                <text key={index} x={x(index)} y={height - 10} textAnchor={index === chart.labels.length - 1 && chart.labels.length > 1 ? "end" : "middle"} fontSize="9" fill="var(--text-tertiary)">{label.length > 9 ? `${label.slice(0, 8)}…` : label}</text>
            ))}
            {chart.series.map((series, seriesIndex) => (
                <g key={series.name}>
                    <polyline fill="none" stroke={color(seriesIndex)} strokeWidth="2" strokeLinejoin="round"
                              points={series.values.flatMap((value, index) => value === null ? [] : [`${x(index)},${y(value)}`]).join(" ")}/>
                    {series.values.map((value, index) => value !== null && (
                        <circle key={index} cx={x(index)} cy={y(value)} r="3" fill={color(seriesIndex)}>
                            <title>{`${chart.labels[index]}: ${number.format(value)}`}</title>
                        </circle>
                    ))}
                </g>
            ))}
        </svg>
    );
};

const Pie = ({chart}: {chart: AssistantChart}) => {
    const values = chart.series[0].values.map((value) => value ?? 0);
    const total = values.reduce((sum, value) => sum + Math.max(value, 0), 0) || 1;
    let angle = -Math.PI / 2;
    const slices = values.map((value, index) => {
        const sweep = (Math.max(value, 0) / total) * Math.PI * 2;
        const start = angle;
        angle += sweep;
        const point = (a: number) => `${60 + 56 * Math.cos(a)},${60 + 56 * Math.sin(a)}`;
        const path = sweep >= Math.PI * 2 - 1e-6
            ? <circle cx="60" cy="60" r="56" fill={color(index)}/>
            : <path d={`M60,60 L${point(start)} A56,56 0 ${sweep > Math.PI ? 1 : 0} 1 ${point(angle)} Z`} fill={color(index)}/>;
        return <g key={index}>{path}<title>{`${chart.labels[index]}: ${number.format(value)}`}</title></g>;
    });
    return (
        <div className="flex items-center gap-4">
            <svg viewBox="0 0 120 120" className="h-28 w-28 shrink-0" aria-hidden="true">{slices}</svg>
            <ul className="min-w-0 space-y-1 text-xs">
                {chart.labels.map((label, index) => (
                    <li key={index} className="flex items-center gap-1.5" style={{color: "var(--text-secondary)"}}>
                        <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-sm" style={{background: color(index)}} aria-hidden="true"/>
                        <span className="truncate">{label}</span>
                        <span className="ms-auto shrink-0 tabular-nums" style={{color: "var(--text-primary)"}}>{number.format(values[index])} ({Math.round((Math.max(values[index], 0) / total) * 100)}%)</span>
                    </li>
                ))}
            </ul>
        </div>
    );
};

/** Gráfica que Aula dibuja a partir de una consulta: barras, líneas o torta, con la tabla de datos a un clic. */
export const AulaChart = ({chart}: {chart: AssistantChart}) => {
    if (chart.labels.length === 0 || chart.series.length === 0) return null;
    const body: ReactNode = chart.type === "lineas" ? <Lines chart={chart}/> : chart.type === "torta" ? <Pie chart={chart}/> : <Bars chart={chart}/>;
    return (
        <figure className="rounded-2xl border p-3.5" style={{borderColor: "var(--border-soft)", background: "var(--surface-muted)"}}
                aria-label={`Gráfica: ${chart.title}`}>
            <figcaption className="mb-2 text-sm font-semibold" style={{color: "var(--text-primary)"}}>{chart.title}</figcaption>
            {body}
            {chart.type !== "torta" && <Legend names={chart.series.map((series) => series.name)}/>}
            <details className="mt-2 text-xs" style={{color: "var(--text-secondary)"}}>
                <summary className="cursor-pointer">Ver datos</summary>
                <div className="mt-1 max-h-40 overflow-auto">
                    <table className="w-full">
                        <thead>
                            <tr><th className="text-left font-semibold"> </th>{chart.series.map((series) => <th key={series.name} className="text-right font-semibold">{series.name}</th>)}</tr>
                        </thead>
                        <tbody>
                            {chart.labels.map((label, row) => (
                                <tr key={row}><td>{label}</td>{chart.series.map((series) => <td key={series.name} className="text-right tabular-nums">{figure(series.values[row])}</td>)}</tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </details>
        </figure>
    );
};
