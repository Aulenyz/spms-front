import {BaseService} from "../BaseService.ts";
import {EvaluationScheme, EvaluationSchemeRequest} from "../../domain/model/academic/EvaluationScheme.ts";

export class EvaluationSchemeService extends BaseService<EvaluationScheme> {

    private static factory: EvaluationSchemeService = new EvaluationSchemeService();

    static get instance(): EvaluationSchemeService {
        return EvaluationSchemeService.factory;
    }

    constructor() {
        super('/evaluation-schemes');
    }

    list(): Promise<EvaluationScheme[]> {
        return this.get<EvaluationScheme[]>();
    }

    save(id: number, request: EvaluationSchemeRequest): Promise<EvaluationScheme> {
        return this.put<EvaluationScheme>(`/${id}`, request);
    }
}
