import {AlertKind, AlertKindIcon, AlertKindLabel, AlertSeverity} from "../../domain/attendance/Attendance.ts";

export const SeverityPill = ({severity}: { severity: AlertSeverity }) => (
    <span className={severity === "HIGH" ? "billing-pill billing-pill-danger" : "billing-pill billing-pill-warning"}>
        {severity === "HIGH" ? "Alta" : "Media"}
    </span>
);

export const KindLabel = ({kind}: { kind: AlertKind }) => (
    <span className="inline-flex items-center gap-2">
        <i className={`fa ${AlertKindIcon[kind]} text-[var(--text-tertiary)]`} aria-hidden="true"/>{AlertKindLabel[kind]}
    </span>
);
