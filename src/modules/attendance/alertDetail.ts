import {formatLocalDate, formatPct, RiskAlert} from "../../domain/attendance/Attendance.ts";

/** Datos propios de cada tipo de alerta, además del mensaje. */
export const alertDetail = (alert: RiskAlert): string | null => {
    switch (alert.type) {
        case "BELOW_MINIMUM_ATTENDANCE":
            return `${formatPct(alert.attendancePct)} de asistencia (mínimo ${formatPct(alert.minAttendancePct)})${alert.subjectName ? ` en ${alert.subjectName}` : ""}`;
        case "CONSECUTIVE_ABSENCES":
        case "ESCALATION":
            return alert.consecutiveDays ? `${alert.consecutiveDays} días seguidos${alert.since ? ` desde el ${formatLocalDate(alert.since)}` : ""}` : null;
        case "LOW_GRADE":
            return `${alert.periodCode ?? ""} · ${alert.lowGradeCount ?? 0} ${alert.lowGradeCount === 1 ? "competencia" : "competencias"} bajo ${alert.minPassing ?? "-"} (la más baja: ${alert.lowestScore ?? "-"})`;
        default:
            return null;
    }
};

