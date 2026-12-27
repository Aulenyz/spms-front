import {BaseService} from "../BaseService.ts";
import {UserAuthority} from "../../domain/model/user/user.ts";
import {Page, Pagination} from "../../domain/filters/Page.ts";
import {pathSegment} from "../../utils/URIs.ts";

export class AuthorityService extends BaseService<UserAuthority> {

    private static factory: AuthorityService = new AuthorityService();

    static get instance(): AuthorityService {
        return AuthorityService.factory;
    }

    constructor() {
        super('/authorities');
    }

    search(term: string, pagination: Pagination = Pagination.default) {
        return super.get<Page<UserAuthority>>('', {...pagination, term});
    }

    async existsByName(name: string): Promise<boolean> {
        const segment = pathSegment(name);
        // Si el valor no puede viajar en la ruta, la API detecta el duplicado al guardar.
        if (segment === undefined) return false;
        const res = await this.get<{ result: boolean; }>(`/name/${segment}/exists`);
        return res.result;
    }

    async existsByKey(key: string): Promise<boolean> {
        const segment = pathSegment(key);
        // Si el valor no puede viajar en la ruta, la API detecta el duplicado al guardar.
        if (segment === undefined) return false;
        const res = await this.get<{ result: boolean; }>(`/key/${segment}/exists`);
        return res.result;
    }
}
