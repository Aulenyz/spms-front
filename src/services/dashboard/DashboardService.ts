import {BaseService} from "../BaseService.ts";
import {DashboardData, DashboardFilters, DashboardTag, DateSpan} from "../../domain/dashboard/Dashboard.ts";

export class DashboardService extends BaseService<DashboardData> {
    private static factory = new DashboardService();

    static get instance(): DashboardService {
        return DashboardService.factory;
    }

    constructor() {
        super("/dashboard");
    }

    filters(): Promise<DashboardFilters> {
        return this.get<DashboardFilters>("/filters");
    }

    section(tag: DashboardTag, {from, to}: DateSpan): Promise<DashboardData> {
        return this.get<DashboardData>(`/${tag}`, {from, to});
    }
}
