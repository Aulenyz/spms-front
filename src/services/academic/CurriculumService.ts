import {BaseService} from "../BaseService.ts";
import {
    FundamentalCompetency,
    SpecificCompetency,
    SpecificCompetencyCreateRequest,
    SpecificCompetencyUpdateRequest,
} from "../../domain/model/academic/Curriculum.ts";

export class CurriculumService extends BaseService {

    private static factory: CurriculumService = new CurriculumService();

    static get instance(): CurriculumService {
        return CurriculumService.factory;
    }

    constructor() {
        super('/curriculum');
    }

    fundamentalCompetencies(): Promise<FundamentalCompetency[]> {
        return this.get<FundamentalCompetency[]>('/fundamental-competencies');
    }

    competencies(subjectId: number | string, gradeLevelId?: number | null): Promise<SpecificCompetency[]> {
        return this.get<SpecificCompetency[]>('/competencies', {subjectId, ...(gradeLevelId ? {gradeLevelId} : {})});
    }

    createCompetency(request: SpecificCompetencyCreateRequest): Promise<SpecificCompetency> {
        return this.post<SpecificCompetency>('/competencies', request);
    }

    updateCompetency(id: number, request: SpecificCompetencyUpdateRequest): Promise<SpecificCompetency> {
        return this.put<SpecificCompetency>(`/competencies/${id}`, request);
    }

    deleteCompetency(id: number): Promise<void> {
        return this.delete<void>(`/competencies/${id}`);
    }
}
