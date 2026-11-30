import {GradeLevel} from "./Academic.ts";

export interface FundamentalCompetency {
    id: number;
    code: string;
    name: string;
    position?: number | null;
}

/** Competencia específica (CE) de una materia y grado. */
export interface SpecificCompetency {
    id: number;
    subject: { id: number; name: string; code: string };
    gradeLevel?: GradeLevel | null;
    fundamentalCompetency?: FundamentalCompetency | null;
    code: string;
    description: string;
    position?: number | null;
    weightGroup?: number | null;
    /** CE "General": la crea el sistema cuando la materia no tiene CE; no se edita ni se elimina. */
    isDefault: boolean;
    active: boolean;
}

export interface SpecificCompetencyCreateRequest {
    subjectId: number;
    gradeLevelId: number;
    fundamentalCompetencyId?: number | null;
    code: string;
    description: string;
    position?: number | null;
    weightGroup?: number | null;
}

export interface SpecificCompetencyUpdateRequest {
    fundamentalCompetencyId?: number | null;
    code: string;
    description: string;
    position: number;
    weightGroup: number;
    active: boolean;
}
