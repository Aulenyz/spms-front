import {DashboardTag} from "./Dashboard.ts";

/** El color, el icono y las cifras que identifican cada área. */
export const DashboardArea: Record<DashboardTag, {
    tone: string;
    icon: string;
    /** La cifra que la resume y la que la acompaña. */
    headline: string;
    companion: string;
    /** Serie que dibuja la evolución de la cifra principal, si la hay. */
    trend?: {chart: string; series: string};
}> = {
    finance: {tone: "emerald", icon: "fa-sack-dollar", headline: "finance.collected", companion: "finance.receivable", trend: {chart: "finance.billed-collected", series: "Cobrado"}},
    enrollment: {tone: "indigo", icon: "fa-user-graduate", headline: "enrollment.enrolled", companion: "enrollment.new", trend: {chart: "enrollment.evolution", series: "Inscritos"}},
    attendance: {tone: "sky", icon: "fa-user-check", headline: "attendance.rate", companion: "attendance.absent", trend: {chart: "attendance.trend", series: "Asistencia"}},
    academic: {tone: "pink", icon: "fa-graduation-cap", headline: "academic.average", companion: "academic.below"},
};

export const KpiIcon: Record<string, string> = {
    "finance.collected": "fa-sack-dollar",
    "finance.billed": "fa-file-invoice-dollar",
    "finance.receivable": "fa-hourglass-half",
    "finance.overdue": "fa-triangle-exclamation",
    "enrollment.enrolled": "fa-users",
    "enrollment.new": "fa-user-plus",
    "enrollment.withdrawn": "fa-user-minus",
    "enrollment.pending": "fa-user-clock",
    "attendance.rate": "fa-user-check",
    "attendance.absent": "fa-user-xmark",
    "attendance.late": "fa-clock",
    "attendance.sessions": "fa-clipboard-list",
    "academic.average": "fa-graduation-cap",
    "academic.below": "fa-arrow-trend-down",
    "academic.graded": "fa-pen-to-square",
};
