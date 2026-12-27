import {BaseService} from "../BaseService.ts";
import {Competency, CompetencyUpdate} from "../../domain/model/academic/Competency.ts";

export class CompetencyService extends BaseService<Competency> {

    private static factory: CompetencyService = new CompetencyService();

    static get instance(): CompetencyService {
        return CompetencyService.factory;
    }

    constructor() {
        super("/curriculum/competencies");
    }

    /** Competencias configuradas de una materia; sin grado, las de todos. */
    bySubject(subjectId: number, gradeLevelId?: number): Promise<Competency[]> {
        return this.get<Competency[]>("", gradeLevelId ? {subjectId, gradeLevelId} : {subjectId});
    }

    save(id: number, values: CompetencyUpdate): Promise<Competency> {
        return this.put<Competency>(`/${id}`, values);
    }
}
