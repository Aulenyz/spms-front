import {BaseService} from "../BaseService.ts";
import {UserInvitation} from "../../domain/model/user/user.ts";
import {pathSegment} from "../../utils/URIs.ts";

export class UserInvitationService extends BaseService<UserInvitation> {

    private static factory: UserInvitationService = new UserInvitationService();

    static get instance(): UserInvitationService {
        return UserInvitationService.factory;
    }

    constructor() {
        super('/users/invitations');
    }

    /** Vuelve a enviar el correo y renueva el vencimiento. */
    resend(id: number): Promise<UserInvitation> {
        return this.post<UserInvitation>(`/${id}/resend`);
    }

    cancel(id: number): Promise<UserInvitation> {
        return this.put<UserInvitation>(`/${id}/cancel`);
    }

    async existsByEmail(email: string): Promise<boolean> {
        const segment = pathSegment(email);
        // Si el valor no puede viajar en la ruta, la API detecta el duplicado al guardar.
        if (segment === undefined) return false;
        const res = await this.get<{ result: boolean; }>(`/email/${segment}/exists`);
        return res.result;
    }
}
