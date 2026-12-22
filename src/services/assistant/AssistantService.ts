import {BaseService} from "../BaseService.ts";

export interface AssistantStatus {
    enabled: boolean;
    /** IAs configuradas, en el orden en que se prueban. */
    providers: string[];
}

/** Conector de Aula para la IA propia de cada persona (MCP). */
export interface ConnectorInfo {
    name: string;
    /** Dirección que se agrega como conector personalizado en la app de IA. */
    url: string;
    /** La IA está encendida en esta organización. */
    enabled: boolean;
}

export interface ConnectorClient {
    name: string;
    redirectUris: string[];
}

export interface ConnectorAuthorizeRequest {
    clientId: string;
    redirectUri: string;
    state?: string;
    codeChallenge: string;
    codeChallengeMethod: string;
}

export class AssistantService extends BaseService<unknown> {
    private static factory = new AssistantService();

    static get instance(): AssistantService {
        return AssistantService.factory;
    }

    constructor() {
        super("/assistant");
    }

    status(): Promise<AssistantStatus> {
        return this.get<AssistantStatus>("/status");
    }

    /** Descripción escrita por la IA para un registro que se está creando (p. ej. un área especializada). */
    /** Descripción sugerida por la IA; para materias también un código que no usa otra materia. */
    /** Nota del recibo escrita por la IA a partir de lo que cubre el pago (sin nombres de personas). */
    paymentNote(request: {concepts: string[]; invoices: string[]; method: string; discount: boolean; partial: boolean}): Promise<{note: string}> {
        return this.post<{note: string}>("/payment-note", request);
    }

    describe(kind: "specialization" | "subject" | "role", name: string, detail?: string): Promise<{description: string; code?: string | null}> {
        return this.post<{description: string; code?: string | null}>("/describe", {kind, name, detail});
    }

    connector(): Promise<ConnectorInfo> {
        return this.get<ConnectorInfo>("/connector");
    }

    connectorClient(clientId: string): Promise<ConnectorClient> {
        return this.get<ConnectorClient>("/connector/client", {clientId});
    }

    /** Aprueba la conexión y devuelve la dirección a la que se envía a la app de IA con su código. */
    authorizeConnector(request: ConnectorAuthorizeRequest): Promise<{redirectUrl: string}> {
        return this.post<{redirectUrl: string}>("/connector/authorize", request);
    }
}
