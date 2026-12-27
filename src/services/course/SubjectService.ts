import {BaseService} from "../BaseService.ts";
import {Page, Pagination} from "../../domain/filters/Page.ts";
import {Subject, SubjectFormValues} from "../../domain/model/course/Subject.ts";
import {Optional, PlainValue, ResultResponse} from "../../domain/types/steoreotype.ts";
import {pathSegment} from "../../utils/URIs.ts";

export class SubjectService extends BaseService<Subject> {
    private static factory: SubjectService = new SubjectService();

    static get instance(): SubjectService {
        return SubjectService.factory;
    }

    constructor() {
        super("/subjects");
    }

    search(filters: Record<string, Optional<PlainValue>> = {}, pagination: Pagination = Pagination.first): Promise<Page<Subject>> {
        // Backend SearchSpecification expects `term` (can be empty).
        const term = (filters.term ?? "").toString();
        const active = filters.active;
        const params: Record<string, Optional<PlainValue>> = {...pagination, term};
        if (active !== "" && active !== undefined && active !== null) params.active = active;
        return this.get<Page<Subject>>("/search", params);
    }

    async existsByName(name: string, id?: number): Promise<boolean> {
        const segment = pathSegment(name ?? "");
        // Si el valor no puede viajar en la ruta, la API detecta el duplicado al guardar.
        if (segment === undefined) return false;
        const endpoint = id ? `/${id}/name/${segment}/exists` : `/name/${segment}/exists`;
        const res = await this.get<ResultResponse<boolean>>(endpoint);
        return Boolean(res.result);
    }

    async existsByCode(code: string, id?: number): Promise<boolean> {
        const segment = pathSegment(code ?? "");
        // Si el valor no puede viajar en la ruta, la API detecta el duplicado al guardar.
        if (segment === undefined) return false;
        const endpoint = id ? `/${id}/code/${segment}/exists` : `/code/${segment}/exists`;
        const res = await this.get<ResultResponse<boolean>>(endpoint);
        return Boolean(res.result);
    }

    createSubject(payload: SubjectFormValues): Promise<Subject> {
        return this.create("", payload) as Promise<Subject>;
    }

    updateSubject(id: number, payload: SubjectFormValues): Promise<Subject> {
        return this.update<SubjectFormValues, Subject>(id, payload);
    }

    updateStatus(id: number | string): Promise<Subject> {
        return this.put<Subject>(`/${id}/status`);
    }
}

