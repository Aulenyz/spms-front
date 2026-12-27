import {assertTabSession, BaseService, bindTabSession, openedElsewhere, sessionChange} from "../BaseService.ts";
import {KeyValue} from "../../domain/types/steoreotype.ts";
import {StorageItem} from "../../domain/types/StorageItem.ts";
import {AuthToken, TokenInfo, TokenResponse} from "../../domain/model/auth/Token.ts";
import {User} from "../../domain/model/user/user.ts";
import {LocalStorage} from "../../utils/LocalStorage.ts";

export class AuthService extends BaseService {

    private static factory: AuthService = new AuthService();

    static get instance(): AuthService {
        return AuthService.factory;
    }

    constructor() {
        super('/auth');
    }

    async currentUser(): Promise<User> {
        return super.get<User>('/current');
    }

    async authenticate(username: string, password: string): Promise<AuthToken> {
        const request: KeyValue = {username, password, grant_type: 'password'};
        const endpoint: string = '/token';
        const {token}: TokenResponse = await this.form<TokenResponse>(endpoint, request, {
            authorization: 'Basic ' + btoa(`${username}:${password}`)
        });
        return this.saveToken(token).info;
    }

    async refreshToken(): Promise<TokenInfo> {
        const response = await this.get<TokenResponse | TokenInfo>("/token/refresh");
        return this.saveToken(response.token);
    }

    replaceToken(token: string): TokenInfo {
        // El token nuevo anula los anteriores: si mientras llegaba solo se cambió de colegio, sigue haciendo falta
        return this.saveToken(token, sessionChange() === 'company');
    }

    get current(): AuthToken {
        return this.getTokenInfo().info;
    }

    getTokenInfo(): TokenInfo {
        const fallback: TokenInfo = {
            token: "",
            info: {
                id: "",
                expiresAt: 0,
                authorities: [],
            } as AuthToken,
        };

        const stored = LocalStorage.getObject<unknown>(StorageItem.TokenInfo, fallback);
        if (!this.isTokenInfo(stored)) return fallback;
        return stored;
    }

    hasUsableToken(): boolean {
        const {token, info} = this.getTokenInfo();
        if (!token?.trim() || token.split(".").length !== 3) return false;
        return Number(info?.expiresAt ?? 0) > Date.now();
    }

    clearSession(): void {
        if (openedElsewhere()) return;
        LocalStorage.remove(StorageItem.TokenInfo);
        bindTabSession();
    }

    logout(): void {
        // Se limpia todo, incluida la organización activa, para que el siguiente usuario no la herede.
        localStorage.clear();
        bindTabSession();
    }

    private saveToken(token: string, keepStale: boolean = false): TokenInfo {
        // La respuesta pudo llegar después de que otra pestaña cambiara la sesión: ese token ya no se guarda.
        if (!keepStale) assertTabSession();
        const previous = this.getTokenInfo().info;
        const current = this.mapTokenToInfo(token);
        const info: AuthToken = {
            id: current.id || previous.id,
            company: current.company ?? previous.company,
            name: current.name ?? previous.name,
            role: current.role ?? previous.role,
            expiresAt: current.expiresAt || previous.expiresAt,
            authorities: current.authorities,
        };
        const tokenInfo: TokenInfo = {info, token};
        localStorage.setItem(StorageItem.TokenInfo, JSON.stringify(tokenInfo));
        if (!keepStale) bindTabSession();
        return tokenInfo;
    }

    private mapTokenToInfo(token: string): AuthToken {
        const base64Url: string = token.split('.')[1];
        const base64: string = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload: string = decodeURIComponent(atob(base64).split('').map((c: string): string =>
            '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)
        ).join(''));
        const payload = JSON.parse(jsonPayload);
        return {
            id: payload.sub,
            company: payload.company,
            name: payload.user,
            role: payload.role,
            expiresAt: payload.exp * 1000,
            authorities: Array.isArray(payload.authorities) ? payload.authorities : []
        };
    }

    private isTokenInfo(value: unknown): value is TokenInfo {
        if (typeof value !== "object" || value === null) return false;
        const tokenInfo = value as Partial<TokenInfo>;
        return typeof tokenInfo.token === "string"
            && typeof tokenInfo.info === "object"
            && tokenInfo.info !== null
            && typeof tokenInfo.info.expiresAt === "number"
            && Array.isArray(tokenInfo.info.authorities);
    }
}
