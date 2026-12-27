import clsx from "clsx";
import {DateRangePicker} from "../../../components/io/DateRangePicker.tsx";
import {DateSpan, fromIsoDate, rangeOptions, RangePreset, toIsoDate} from "../../../domain/dashboard/Dashboard.ts";

type RangeFilterProps = {
    preset: RangePreset;
    span: DateSpan;
    choose: (value: RangePreset) => void;
    pick: (value: DateSpan) => void;
};

/** Hoy, ayer, semana o las fechas que se elijan. */
export const RangeFilter = ({preset, span, choose, pick}: RangeFilterProps) => (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div role="group" aria-label="Rango de fechas" className="flex rounded-full border border-line bg-surface p-1 shadow-soft">
            {rangeOptions.map((option) => (
                <button key={option.value} type="button" aria-pressed={preset === option.value} onClick={() => choose(option.value)}
                        className={clsx("h-9 flex-auto whitespace-nowrap rounded-full px-3 text-xs font-bold transition-colors duration-fast sm:px-4 sm:text-sm",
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
