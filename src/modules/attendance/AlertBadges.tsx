import {AlertKind, AlertKindIcon, AlertKindLabel, AlertSeverity} from "../../domain/attendance/Attendance.ts";
import {StatusDot} from "../../components/ui/data/StatusDot.tsx";

export const SeverityPill = ({severity}: { severity: AlertSeverity }) => (
    <StatusDot tone={severity === "HIGH" ? "danger" : "warning"}>{severity === "HIGH" ? "Alta" : "Media"}</StatusDot>
);

export const KindLabel = ({kind}: { kind: AlertKind }) => (
    <span className="inline-flex items-center gap-2">
        <i className={`fa ${AlertKindIcon[kind]} text-[var(--text-tertiary)]`} aria-hidden="true"/>{AlertKindLabel[kind]}
    </span>
);
