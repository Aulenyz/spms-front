import {BaseService} from "../BaseService.ts";
import {
    CompetencySheet,
    FinalGrades,
    GradePeriodRef,
    PeriodDeadlinesRequest,
} from "../../domain/model/course/CompetencyGrades.ts";

/** Vista de dirección de las notas por competencia de un curso (solo lectura) y control de los períodos. */
export class CourseGradesService extends BaseService {

    private static factory: CourseGradesService = new CourseGradesService();

    static get instance(): CourseGradesService {
        return CourseGradesService.factory;
    }

    constructor() {
        super('/courses');
    }

    sheet(courseId: string | number, periodId: number, assignmentId: number): Promise<CompetencySheet> {
        return this.get<CompetencySheet>(`/${courseId}/competency-grades/${periodId}`, {assignmentId});
    }

    finalGrades(courseId: string | number): Promise<FinalGrades> {
        return this.get<FinalGrades>(`/${courseId}/final-grades`);
    }

    lock(courseId: string | number, periodId: number, reason: string): Promise<GradePeriodRef> {
        return this.post<GradePeriodRef>(`/${courseId}/competency-grades/${periodId}/lock`, {reason});
    }

    /** Sin `assignmentId` desbloquea el período; con él reabre las notas publicadas de esa materia. */
    reopen(courseId: string | number, periodId: number, reason: string, assignmentId?: number): Promise<GradePeriodRef> {
        return this.post<GradePeriodRef>(`/${courseId}/competency-grades/${periodId}/reopen`, {reason, ...(assignmentId ? {assignmentId} : {})});
    }

    updateDeadlines(courseId: string | number, periodId: number, request: PeriodDeadlinesRequest): Promise<GradePeriodRef> {
        return this.put<GradePeriodRef>(`/${courseId}/competency-grades/${periodId}/deadlines`, request);
    }
}
