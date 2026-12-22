export type EducationLevelCode = "INITIAL" | "PRIMARY" | "SECONDARY" | "TECHNICAL";

export interface EducationLevel {
    id: number;
    code: EducationLevelCode;
    name: string;
}

export interface GradeLevel {
    id: number;
    educationLevelId: number;
    educationLevelCode: EducationLevelCode;
    cycle?: number;
    ordinal: number;
    name: string;
    hasModality?: boolean;
}

export interface Shift {
    id: number;
    code: string;
    name: string;
}
