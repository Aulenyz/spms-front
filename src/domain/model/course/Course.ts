import {BaseModel} from "../BaseModel.ts";
import {GradeLevel, Shift} from "../academic/Academic.ts";
import {Subject} from "./Subject.ts";
import {TemplateSlot} from "../../../modules/course/template/schedule.ts";

export interface Course extends BaseModel {
    name: string;
    active: boolean;
    type: GradeType;
    division: string;
    specialization: Specialization | null;
    /** Curso base del que se generó; vacío solo en cursos antiguos creados sin curso base. */
    templateId?: number | null;
    academicAssignments?: CourseAcademicAssignment[];
}

export interface CourseAcademicAssignment extends BaseModel {
    subject: Subject;
    teacher?: CourseTeacher | null;
    /** Clases de la semana que el curso tiene para la materia (copia del curso base al generarlo o actualizarlo). */
    slots?: TemplateSlot[];
}

export interface CourseTeacher {
    id: number;
    name: string;
    email: string;
    image?: string;
}

export interface CourseTemplate extends BaseModel {
    name?: string;
    count: number;
    type?: GradeType;
    specialization: Specialization | null;
    /** Grado y jornada; vacíos en los cursos base creados antes de que existieran. */
    gradeLevel?: GradeLevel | null;
    shift?: Shift | null;
    /** Un curso base inactivo ya no genera cursos. */
    active?: boolean;
}

export interface Specialization extends BaseModel {
    name: string;
    description?: string;
    type: GradeType;
    active: boolean;
}

export interface SpecializationFormValues {
    name: string;
    description?: string;
    type: GradeType;
}

export enum GradeType {
    INITIAL = "INITIAL",
    PRIMARY = "PRIMARY",
    SECONDARY = "SECONDARY",
    TECHNICAL = "TECHNICAL",
}

export const GradeTypeLabel: Record<GradeType, string> = {
    INITIAL: "Inicial",
    PRIMARY: "Primaria",
    SECONDARY: "Secundaria",
    TECHNICAL: "Técnico",
};
