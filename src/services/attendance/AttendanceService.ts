import {BaseService} from "../BaseService.ts";
import {Page} from "../../domain/filters/Page.ts";
import {
    AbsenceExcuse,
    AbsenceExcuseFilters,
    AbsenceExcuseRequest,
    AlertFilters,
    AttendanceSummary,
    RiskAlert,
} from "../../domain/attendance/Attendance.ts";

export class AttendanceService extends BaseService {
    private static factory: AttendanceService = new AttendanceService();

    static get instance(): AttendanceService {
        return AttendanceService.factory;
    }

    constructor() {
        super("/attendance");
    }

    /** Acumulado del año escolar y, con `month` (yyyy-MM), el de ese mes; `assignmentId` limita a una materia. */
    summary(courseId: number | string, month?: string, assignmentId?: number): Promise<AttendanceSummary> {
        return this.get<AttendanceSummary>(`/courses/${courseId}/summary`, {month: month || undefined, assignmentId});
    }
}

export class AbsenceExcuseService extends BaseService {
    private static factory: AbsenceExcuseService = new AbsenceExcuseService();

    static get instance(): AbsenceExcuseService {
        return AbsenceExcuseService.factory;
    }

    constructor() {
        super("/absence-excuses");
    }

    search(filters: AbsenceExcuseFilters, page: number, size: number): Promise<Page<AbsenceExcuse>> {
        return this.get<Page<AbsenceExcuse>>("", {...filters, page, size});
    }

    register(request: AbsenceExcuseRequest): Promise<AbsenceExcuse> {
        return this.post<AbsenceExcuse>("", request);
    }

    approve(id: number, note?: string): Promise<AbsenceExcuse> {
        return this.post<AbsenceExcuse>(`/${id}/approve`, {note: note || undefined});
    }

    reject(id: number, note?: string): Promise<AbsenceExcuse> {
        return this.post<AbsenceExcuse>(`/${id}/reject`, {note: note || undefined});
    }
}

export class AlertService extends BaseService {
    private static factory: AlertService = new AlertService();

    static get instance(): AlertService {
        return AlertService.factory;
    }

    constructor() {
        super("/alerts");
    }

    search(filters: AlertFilters, page: number, size: number): Promise<Page<RiskAlert>> {
        return this.get<Page<RiskAlert>>("", {...filters, page, size});
    }
}
