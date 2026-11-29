import {BaseService} from "../BaseService.ts";
import {SchoolProfile, SchoolProfileRequest} from "../../domain/model/organization/SchoolProfile.ts";

export class SchoolProfileService extends BaseService<SchoolProfile> {

    private static factory: SchoolProfileService = new SchoolProfileService();

    static get instance(): SchoolProfileService {
        return SchoolProfileService.factory;
    }

    constructor() {
        super('/organization/school-profile');
    }

    current(): Promise<SchoolProfile> {
        return this.get<SchoolProfile>();
    }

    save(request: SchoolProfileRequest): Promise<SchoolProfile> {
        return this.put<SchoolProfile>('', request);
    }
}
