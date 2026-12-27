import {GradeLevel} from "./Academic.ts";

/** Competencia específica (CE) de una materia y un grado. */
export interface Competency {
    id: number;
    subject: {id: number; name: string; code?: string | null};
    gradeLevel: GradeLevel;
    code: string;
    description: string;
    position: number;
    weightGroup: number;
    /** La competencia General la maneja el sistema y no se modifica. */
    isDefault: boolean;
    active: boolean;
}

export type CompetencyUpdate = Pick<Competency, "code" | "description" | "position" | "weightGroup" | "active">;
