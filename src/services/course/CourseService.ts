import {BaseService} from "../BaseService.ts";
import {Course, CourseAcademicAssignment} from "../../domain/model/course/Course.ts";
import {Page, Pagination} from "../../domain/filters/Page.ts";
import {Subject} from "../../domain/model/course/Subject.ts";
import {TeacherOption} from "./CourseTemplateService.ts";
import {EvaluationPeriod, EvaluationPeriodRequest} from "../../domain/model/course/EvaluationPeriod.ts";

export type CourseAcademicAssignmentRequest = {
    subjectId: number;
    teacherId: number;
};

export class CourseService extends BaseService<Course> {
    private static factory: CourseService = new CourseService();

    static get instance(): CourseService {
        return CourseService.factory;
    }

    constructor() {
        super("/courses");
    }

    search(term: string, pagination: Pagination = Pagination.first): Promise<Page<Course>> {
        // Backend expects `term` always present (even when empty).
        return this.get<Page<Course>>("/search", {...pagination, term: term ?? ""});
    }

    subjectOptions(term: string = ""): Promise<Subject[]> {
        return this.get<Subject[]>("/subject-options", {term});
    }

    teacherOptions(term: string = ""): Promise<TeacherOption[]> {
        return this.get<TeacherOption[]>("/teacher-options", {term});
    }

    saveAcademicAssignment(courseId: string | number, request: CourseAcademicAssignmentRequest): Promise<CourseAcademicAssignment> {
        return this.put<CourseAcademicAssignment>(`/${courseId}/academic-assignments`, request);
    }

    updateAcademicAssignment(courseId: string | number, assignmentId: number, request: CourseAcademicAssignmentRequest): Promise<CourseAcademicAssignment> {
        return this.put<CourseAcademicAssignment>(`/${courseId}/academic-assignments/${assignmentId}`, request);
    }

    deleteAcademicAssignment(courseId: string | number, assignmentId: number): Promise<unknown> {
        return this.delete<unknown>(`/${courseId}/academic-assignments/${assignmentId}`);
    }

    evaluationPeriods(courseId: string | number): Promise<EvaluationPeriod[]> {
        return this.get<EvaluationPeriod[]>(`/${courseId}/evaluation-periods`);
    }

    /** Acta final del curso en Excel. */
    exportActa(courseId: string | number): Promise<Blob> {
        return this.get<Blob>(`/${courseId}/acta/export`);
    }

    /** Boletín (Informe de Evaluación en Inicial) de un período o, sin él, del año escolar. */
    exportReportCard(courseId: string | number, studentId: number, periodId?: number): Promise<Blob> {
        return this.get<Blob>(`/${courseId}/report-cards/${studentId}/export`, periodId ? {periodId} : {});
    }

    exportGradeRegister(courseId: string | number, studentId: number): Promise<Blob> {
        return this.get<Blob>(`/${courseId}/grade-register/${studentId}/export`);
    }

    createEvaluationPeriod(courseId: string | number, request: EvaluationPeriodRequest): Promise<EvaluationPeriod> {
        return this.post<EvaluationPeriod>(`/${courseId}/evaluation-periods`, request);
    }

    updateEvaluationPeriod(courseId: string | number, periodId: number, request: EvaluationPeriodRequest): Promise<EvaluationPeriod> {
        return this.put<EvaluationPeriod>(`/${courseId}/evaluation-periods/${periodId}`, request);
    }

    deleteEvaluationPeriod(courseId: string | number, periodId: number): Promise<void> {
        return this.delete<void>(`/${courseId}/evaluation-periods/${periodId}`);
    }

    /** Reparte el año escolar del curso en `count` períodos iguales (el curso no debe tener ninguno). */
    generateEvaluationPeriods(courseId: string | number, count: number): Promise<EvaluationPeriod[]> {
        return this.post<EvaluationPeriod[]>(`/${courseId}/evaluation-periods/generate`, {count});
    }

    /** Copia los períodos a las demás secciones del curso base que no tengan; devuelve esas secciones. */
    copyEvaluationPeriods(courseId: string | number): Promise<string[]> {
        return this.post<string[]>(`/${courseId}/evaluation-periods/copy-to-sections`);
    }
}
