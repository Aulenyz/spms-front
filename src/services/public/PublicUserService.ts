import {channelHeaders, environment} from "../../environment/environment.ts";
import {DocumentType, PublicRegisterUserFormValues} from "../../domain/model/user/user.ts";
import {pathSegment} from "../../utils/URIs.ts";

const jsonHeaders = {
    "Content-Type": "application/json",
    ...channelHeaders(),
};

const normalizeFetchError = (error: unknown) => {
    if (typeof error === "object" && error !== null && "status" in error) return error;
    return {status: 503, message: "No fue posible conectar con el sistema."};
};

const parseJson = async <T>(response: Response): Promise<T> => {
    if (!response.ok) {
        const text = await response.text();
        try {
            throw JSON.parse(text);
        } catch {
            throw {message: text || response.statusText, status: response.status};
        }
    }
    return response.json() as Promise<T>;
};

export interface UserInvitationRegistrationDetails {
    existingUser: boolean;
    email: string;
    organization: string;
    role: string;
}

export class PublicUserService {
    private static factory = new PublicUserService();

    static get instance(): PublicUserService {
        return PublicUserService.factory;
    }

    private readonly baseURL = `${environment.apiURL}/users`;

    async tokenIsValid(token: string): Promise<boolean> {
        try {
            const response = await fetch(`${this.baseURL}/token/${encodeURIComponent(token)}/valid`, {
                method: "GET",
                headers: jsonHeaders,
            });
            return parseJson<boolean>(response);
        } catch (error) {
            throw normalizeFetchError(error);
        }
    }

    async registrationDetails(token: string): Promise<UserInvitationRegistrationDetails> {
        try {
            const response = await fetch(`${this.baseURL}/token/${encodeURIComponent(token)}/details`, {
                method: "GET",
                headers: jsonHeaders,
            });
            return parseJson<UserInvitationRegistrationDetails>(response);
        } catch (error) {
            throw normalizeFetchError(error);
        }
    }

    async associateExisting(token: string): Promise<void> {
        try {
            const response = await fetch(`${this.baseURL}/register/existing`, {
                method: "POST",
                headers: jsonHeaders,
                body: JSON.stringify({token}),
            });
            if (!response.ok) {
                const text = await response.text();
                try {
                    throw JSON.parse(text);
                } catch {
                    throw {message: text || response.statusText, status: response.status};
                }
            }
        } catch (error) {
            throw normalizeFetchError(error);
        }
    }

    async existsByUsername(username: string): Promise<boolean> {
        const segment = pathSegment(username);
        // Si el valor no puede viajar en la ruta, la API detecta el duplicado al guardar.
        if (segment === undefined) return false;
        try {
            const response = await fetch(`${this.baseURL}/username/${segment}/exists`, {
                method: "GET",
                headers: jsonHeaders,
            });
            return parseJson<boolean>(response);
        } catch (error) {
            throw normalizeFetchError(error);
        }
    }

    async existsByDocument(document: string, type: DocumentType, token: string): Promise<boolean> {
        const segment = pathSegment(document);
        // Si el valor no puede viajar en la ruta, la API detecta el duplicado al guardar.
        if (segment === undefined) return false;
        try {
            const response = await fetch(
                `${this.baseURL}/document/${segment}/type/${encodeURIComponent(type)}/exists?token=${encodeURIComponent(token)}`,
                {
                    method: "GET",
                    headers: jsonHeaders,
                }
            );
            return parseJson<boolean>(response);
        } catch (error) {
            throw normalizeFetchError(error);
        }
    }

    async register(payload: PublicRegisterUserFormValues): Promise<void> {
        try {
            const response = await fetch(`${this.baseURL}/register`, {
                method: "POST",
                headers: jsonHeaders,
                body: JSON.stringify(payload),
            });
            if (!response.ok) {
                const text = await response.text();
                try {
                    throw JSON.parse(text);
                } catch {
                    throw {message: text || response.statusText, status: response.status};
                }
            }
        } catch (error) {
            throw normalizeFetchError(error);
        }
    }
}
