import {BaseService} from "../BaseService.ts";
import {ChangePassword} from "../../domain/model/account/ChangePassword.ts";

export class ChangePasswordService extends BaseService {
    private static factory: ChangePasswordService = new ChangePasswordService();

    static get instance(): ChangePasswordService {
        return ChangePasswordService.factory;
    }

    constructor() {
        super('/account/recover/change');
    }

    /** Devuelve el token que reemplaza al actual, que queda revocado. */
    change(values: ChangePassword): Promise<{token: string}> {
        return this.post<{token: string}>('', values);
    }
}