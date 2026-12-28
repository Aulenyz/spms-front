import {useMemo, useState} from "react";
import clsx from "clsx";
import {DateRangePicker} from "../../../components/io/DateRangePicker.tsx";
import {SearchSelect} from "../../../components/io/input/SearchSelect.tsx";
import {DateSpan, fromIsoDate, rangeOptions, SchoolYear, toIsoDate} from "../../../domain/dashboard/Dashboard.ts";
import {SelectOption} from "../../../domain/types/steoreotype.ts";
import {useRange} from "./useDashboard.ts";

const toValue = ({from, to}: DateSpan) => `${from}_${to}`;

/** Cada año escolar seguido de sus períodos de evaluación; el valor de cada opción son sus fechas. */
const periodOptions = (years: SchoolYear[]): SelectOption[] => years.flatMap((year) => [
    {value: toValue(year), description: `Año escolar ${year.name}`},
    ...year.evaluations.map((period) => ({
        value: toValue(period),
        description: year.current ? period.name : `${period.name} · ${year.name}`,
    })),
]);

/** Para buscar sin distinguir mayúsculas ni tildes. */
const plain = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();

type PeriodFilterProps = {years: SchoolYear[]; value: DateSpan | null; active: boolean; onChange: (value: DateSpan) => void};

/** El selector de período, con búsqueda como el de Cursos. */
const PeriodFilter = ({years, value, active, onChange}: PeriodFilterProps) => {
    const [term, setTerm] = useState("");
    const all = useMemo(() => periodOptions(years), [years]);
    const selected = value ? toValue(value) : "";
    const options = useMemo(() => all.filter((option) => plain(option.description).includes(plain(term))), [all, term]);

    return (
        <SearchSelect text="Período escolar" hasError={false} keepSelection searchDelay={0}
                      value={selected} options={options} onSearch={setTerm}
                      onSelect={(chosen) => {
                          // Borrar el texto para buscar no cambia el período
                          if (!chosen) return;
                          const [from, to] = String(chosen).split("_");
                          onChange({from, to});
                      }}
                      className={clsx("select-sm w-full", active && "border-accent text-accent")}/>
    );
};

/** El período escolar, por un lado; por otro, hoy, ayer, semana o las fechas que se elijan. */
export const RangeFilter = ({range}: {range: ReturnType<typeof useRange>}) => {
    const {preset, span, period, periods, choose, pick, choosePeriod} = range;
    return (
        // Desde tableta van en una sola línea, también con "Personalizado": el selector y el calendario ceden ancho
        <div className="flex w-full flex-col gap-2 md:w-auto md:flex-auto md:flex-row md:flex-wrap md:items-center md:justify-end xl:gap-3">
            {periods.length > 0 && (
                <div className="w-full md:w-auto md:min-w-[150px] md:max-w-[240px] md:flex-1">
                    <PeriodFilter years={periods} value={period} active={preset === "period"} onChange={choosePeriod}/>
                </div>
            )}
            <div role="group" aria-label="Rango de fechas" className="flex rounded-full border border-line bg-surface p-1 shadow-soft">
                {rangeOptions.map((option) => (
                    <button key={option.value} type="button" aria-pressed={preset === option.value} onClick={() => choose(option.value)}
                            className={clsx("h-9 flex-auto whitespace-nowrap rounded-full px-2 text-xs font-bold transition-colors duration-fast md:px-1.5 xl:px-4 xl:text-sm",
                                preset === option.value ? "bg-accent text-white shadow-soft" : "text-fg-secondary hover:text-fg")}>
                        {option.label}
                    </button>
                ))}
            </div>
            {preset === "custom" && (
                <DateRangePicker className="w-full md:w-auto md:min-w-[240px] md:max-w-[250px] md:flex-1" start={fromIsoDate(span.from)} end={fromIsoDate(span.to)}
                                 onChange={(start, end) => pick({from: toIsoDate(start), to: toIsoDate(end)})}/>
            )}
        </div>
    );
};
