import {BaseService} from "../BaseService.ts";
import {EducationLevel, GradeLevel, Shift} from "../../domain/model/academic/Academic.ts";

/** Catálogos académicos compartidos: niveles, grados y jornadas. */
export class AcademicCatalogService extends BaseService {

    private static factory: AcademicCatalogService = new AcademicCatalogService();

    static get instance(): AcademicCatalogService {
        return AcademicCatalogService.factory;
    }

    constructor() {
        super('/academic');
    }

    educationLevels(): Promise<EducationLevel[]> {
        return this.get<EducationLevel[]>('/education-levels');
    }

    gradeLevels(educationLevelId?: number): Promise<GradeLevel[]> {
        return this.get<GradeLevel[]>('/grade-levels', educationLevelId ? {educationLevelId} : {});
    }

    shifts(): Promise<Shift[]> {
        return this.get<Shift[]>('/shifts');
    }
}
