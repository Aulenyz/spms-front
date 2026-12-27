import clsx from "clsx";
import {DateRangePicker} from "../../../components/io/DateRangePicker.tsx";
import {fromIsoDate, rangeOptions, SchoolYear, toIsoDate} from "../../../domain/dashboard/Dashboard.ts";
import {useRange} from "./useDashboard.ts";

/** Los períodos de cada año escolar; el valor de cada opción son sus fechas. */
const PeriodOptions = ({year}: {year: SchoolYear}) => (
    <optgroup label={year.name}>
        <option value={`${year.from}_${year.to}`}>Año escolar {year.name}</option>
        {year.evaluations.map((period) => (
            <option key={period.name} value={`${period.from}_${period.to}`}>{period.name}{!year.current && ` · ${year.name}`}</option>
        ))}
    </optgroup>
);

/** El período escolar, por un lado; por otro, hoy, ayer, semana o las fechas que se elijan. */
export const RangeFilter = ({range}: {range: ReturnType<typeof useRange>}) => {
    const {preset, span, periods, choose, pick, choosePeriod} = range;
    return (
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end sm:gap-3">
            {periods.length > 0 && (
                <select className={clsx("select select-bordered select-sm h-11 w-full rounded-full bg-surface text-sm font-bold shadow-soft sm:w-[220px]",
                    preset === "period" ? "border-accent text-accent" : "text-fg-secondary")}
                        aria-label="Período escolar" value={preset === "period" ? `${span.from}_${span.to}` : ""}
                        onChange={(event) => {
                            const [from, to] = event.target.value.split("_");
                            choosePeriod(from ? {from, to} : null);
                        }}>
                    <option value="">Período escolar</option>
                    {periods.map((year) => <PeriodOptions key={year.name} year={year}/>)}
                </select>
            )}
            <div role="group" aria-label="Rango de fechas" className="flex rounded-full border border-line bg-surface p-1 shadow-soft">
                {rangeOptions.map((option) => (
                    <button key={option.value} type="button" aria-pressed={preset === option.value} onClick={() => choose(option.value)}
                            className={clsx("h-9 flex-auto whitespace-nowrap rounded-full px-2 text-xs font-bold transition-colors duration-fast sm:px-4 sm:text-sm",
                                preset === option.value ? "bg-accent text-white shadow-soft" : "text-fg-secondary hover:text-fg")}>
                        {option.label}
                    </button>
                ))}
            </div>
            {preset === "custom" && (
                <DateRangePicker className="w-full sm:w-[250px]" start={fromIsoDate(span.from)} end={fromIsoDate(span.to)}
                                 onChange={(start, end) => pick({from: toIsoDate(start), to: toIsoDate(end)})}/>
            )}
        </div>
    );
};
