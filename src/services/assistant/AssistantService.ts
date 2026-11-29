import {BaseService} from "../BaseService.ts";
import {PaymentMethod} from "../../domain/billing/Invoice.ts";

export type ChatRole = "user" | "assistant";

export interface ChatMessage {
    role: ChatRole;
    content: string;
}

/** Pago preparado por el asistente: no se registra hasta que el usuario lo confirma. */
export interface PaymentDraft {
    studentId: number;
    studentName: string;
    method: PaymentMethod;
    reference?: string;
    total: number;
    lines: {invoiceId: number; invoiceNumber: string; description?: string; amount: number}[];
}

export interface ChatReply {
    reply: string;
    drafts: PaymentDraft[];
    /** IA que respondió (puede ser una de respaldo). */
    provider?: string;
}

export interface AssistantStatus {
    enabled: boolean;
    /** IAs configuradas, en el orden en que se prueban. */
    providers: string[];
}

/** Interruptor y límites diarios de llamadas de la organización. */
export interface AssistantSettings {
    enabled: boolean;
    organizationDailyLimit: number;
    userDailyLimit: number;
    /** Límite diario más alto que se acepta. */
    maxDailyLimit: number;
}

export type AssistantSettingsRequest = Partial<Pick<AssistantSettings, "enabled" | "organizationDailyLimit" | "userDailyLimit">>;

export interface AssistantUsage {
    today: {
        day?: string;
        organizationCalls: number;
        organizationLimit: number;
        userCalls: number;
        userLimit: number;
        /** Cuándo se reinicia el conteo diario (fecha y hora con zona). */
        resetsAt: string;
    };
    month: {month?: string; calls: number; byFeature: Record<string, number>};
}

export class AssistantService extends BaseService<ChatReply> {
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

    chat(messages: ChatMessage[]): Promise<ChatReply> {
        return this.post<ChatReply>("/chat", {messages});
    }

    settings(): Promise<AssistantSettings> {
        return this.get<AssistantSettings>("/settings");
    }

    updateSettings(request: AssistantSettingsRequest): Promise<AssistantSettings> {
        return this.put<AssistantSettings>("/settings", request);
    }

    usage(): Promise<AssistantUsage> {
        return this.get<AssistantUsage>("/usage");
    }
}
