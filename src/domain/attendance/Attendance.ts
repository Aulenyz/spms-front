export type AttendanceMode = "DAY" | "SUBJECT";

export type AttendanceTally = {
    workedDays: number;
    present: number;
    late: number;
    absent: number;
    excused: number;
    effectiveAbsences: number;
    /** `null` cuando todavía no hay clases dadas. */
    attendancePct: number | null;
    atRisk: boolean;
};

export type AttendanceSubjectTally = {
    assignmentId: number | null;
    subject: string | null;
    tally: AttendanceTally;
};

export type AttendanceStudentRow = {
    studentId: number;
    document: string | null;
    firstname: string;
    lastname: string;
    withdrawnOn: string | null;
    atRisk: boolean;
    year: AttendanceTally;
    monthTally: AttendanceTally | null;
    subjects: AttendanceSubjectTally[];
};

export type AttendanceSummary = {
    courseId: number;
    courseName: string;
    courseDivision?: string | null;
    mode: AttendanceMode;
    month: string | null;
    from: string;
    to: string;
    minAttendancePct: number;
    tardiesPerAbsence: number;
    schemeValidated: boolean;
    students: AttendanceStudentRow[];
};

export type ExcuseStatus = "PENDING" | "APPROVED" | "REJECTED";

export const ExcuseStatusLabel: Record<ExcuseStatus, string> = {
    PENDING: "Pendiente",
    APPROVED: "Aprobada",
    REJECTED: "Rechazada",
};

export type AbsenceExcuse = {
    id: number;
    studentId: number;
    studentName: string;
    courseId: number;
    courseName: string;
    courseDivision?: string | null;
    startDate: string;
    endDate: string;
    reason: string;
    supportUrl: string | null;
    status: ExcuseStatus;
    createdById: number;
    createdAt: string;
    resolvedById: number | null;
    resolvedByName: string | null;
    resolvedAt: string | null;
    resolutionNote: string | null;
};

export type AbsenceExcuseRequest = {
    studentId: number;
    courseId: number;
    startDate: string;
    endDate: string;
    reason: string;
    supportUrl?: string;
};

export type AbsenceExcuseFilters = {
    status?: ExcuseStatus;
    courseId?: number;
    from?: string;
    to?: string;
};

export type AlertKind = "BELOW_MINIMUM_ATTENDANCE" | "CONSECUTIVE_ABSENCES" | "ESCALATION" | "LOW_GRADE";

export const AlertKindLabel: Record<AlertKind, string> = {
    BELOW_MINIMUM_ATTENDANCE: "Asistencia bajo el mínimo",
    CONSECUTIVE_ABSENCES: "Ausencias consecutivas",
    ESCALATION: "Escalamiento",
    LOW_GRADE: "Nota baja",
};

export const AlertKindIcon: Record<AlertKind, string> = {
    BELOW_MINIMUM_ATTENDANCE: "fa-user-clock",
    CONSECUTIVE_ABSENCES: "fa-calendar-xmark",
    ESCALATION: "fa-triangle-exclamation",
    LOW_GRADE: "fa-arrow-trend-down",
};

export type AlertSeverity = "HIGH" | "MEDIUM";

export type RiskAlert = {
    type: AlertKind;
    severity: AlertSeverity;
    courseId: number;
    courseName: string;
    courseDivision?: string | null;
    studentId: number;
    studentName: string;
    assignmentId: number | null;
    subjectName: string | null;
    message: string;
    consecutiveDays: number | null;
    since: string | null;
    attendancePct: number | null;
    minAttendancePct: number | null;
    periodCode: string | null;
    lowGradeCount: number | null;
    lowestScore: number | null;
    minPassing: number | null;
};

export type AlertFilters = {
    courseId?: number;
    kind?: AlertKind;
};

/** Fecha `yyyy-MM-dd` legible, sin desfase por zona horaria. */
export const formatLocalDate = (value: string | null | undefined): string => {
    if (!value) return "-";
    const [year, month, day] = value.slice(0, 10).split("-").map(Number);
    return new Date(year, month - 1, day).toLocaleDateString("es-DO", {day: "numeric", month: "short", year: "numeric"});
};

export const formatPct = (value: number | null | undefined): string =>
    value === null || value === undefined ? "-" : `${Number(value).toFixed(2).replace(/\.?0+$/, "")}%`;
