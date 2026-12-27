import clsx from "clsx";
import {Change, changeOf, DashboardKpi} from "../../../domain/dashboard/Dashboard.ts";

const ARROW: Record<Change["direction"], string> = {up: "fa-arrow-up", down: "fa-arrow-down", same: "fa-equals"};
const VERDICT: Record<Change["verdict"], string> = {better: "mejora", worse: "empeora", neutral: ""};

/** El cambio respecto al rango anterior. El color dice si es bueno; la flecha, hacia dónde fue. */
export const ChangePill = ({kpi, onColor = false}: {kpi: DashboardKpi; onColor?: boolean}) => {
    const change = changeOf(kpi);
    if (!change) return null;
    return (
        <span className={clsx("dash-pill", onColor && "dash-pill-on-color")} data-verdict={change.verdict}>
            <i className={`fa ${ARROW[change.direction]}`} aria-hidden="true"/>
            {change.text}
            {VERDICT[change.verdict] && <span className="sr-only">, {VERDICT[change.verdict]}</span>}
        </span>
    );
};
