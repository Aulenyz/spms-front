import {BaseService} from "../../BaseService.ts";
import {Enrollment, EnrollmentStatus} from "../../../domain/student/Enrollment.ts";
import {Page, Pagination} from "../../../domain/filters/Page.ts";
import {EnrollmentPreview, EnrollmentStanding} from "../../../domain/billing/Invoice.ts";
import {Course} from "../../../domain/model/course/Course.ts";

export class EnrollmentService extends BaseService<Enrollment> {

    private static factory: EnrollmentService = new EnrollmentService();

    static get instance(): EnrollmentService {
        return EnrollmentService.factory;
    }

    constructor() {
        super('/enrollments');
    }

    async getTotalByStatus(periodId: number): Promise<Record<EnrollmentStatus, number>> {
        const url = `/grouped?periodId=${periodId}`;
        return super.get<Record<EnrollmentStatus, number>>(url);
    }

    /** Si el estudiante está inscrito en el periodo actual (la caja lo exige antes de otros conceptos). */
    standing(studentId: number): Promise<EnrollmentStanding> {
        return this.get<EnrollmentStanding>("/standing", {studentId});
    }

    /** Lo que cobraría inscribirlo en ese curso y lo que hay que resolver antes. */
    preview(studentId: number, courseId: number): Promise<EnrollmentPreview> {
        return this.get<EnrollmentPreview>("/preview", {studentId, courseId});
    }

    /** Secciones activas del mismo curso a las que se puede pasar. */
    sections(id: number): Promise<Course[]> {
        return this.get<Course[]>(`/${id}/sections`);
    }

    /** Pasa al estudiante a otra sección con sus notas y excusas, sin facturar de nuevo. */
    changeSection(id: number, payload: {courseId: number; date?: string; reason?: string}): Promise<Enrollment> {
        return this.post<Enrollment>(`/${id}/change-section`, payload);
    }

    /** Retira la inscripción: fecha (primer día fuera) y motivo obligatorios. */
    withdraw(id: number, payload: {date: string; reason: string}): Promise<Enrollment> {
        return this.post<Enrollment>(`/${id}/withdraw`, payload);
    }

    /** Reintegra al estudiante retirado al mismo curso; la fecha por defecto es hoy. */
    reinstate(id: number, payload: {date?: string; note?: string} = {}): Promise<Enrollment> {
        return this.post<Enrollment>(`/${id}/reinstate`, payload);
    }

    /** Registra el centro de origen de un estudiante trasladado. */
    registerTransfer(id: number, payload: {transferredFrom: string; notes?: string}): Promise<Enrollment> {
        return this.put<Enrollment>(`/${id}/transfer`, payload);
    }

    byCourse(courseId: number | string, term: string = "", pagination: Pagination = Pagination.default): Promise<Page<Enrollment>> {
        return this.getAll({courseId, term}, pagination);
    }
}
