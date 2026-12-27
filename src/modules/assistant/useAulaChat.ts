import {useIsMutating, useMutation, useQuery, useQueryClient} from "@tanstack/react-query";
import {AssistantChart, AssistantService, AssistantStatus, ChatMessage, Conversation, PaymentDraft} from "../../services/assistant/AssistantService.ts";
import {ReceiptService} from "../../services/billing/BillingService.ts";
import {queryKeys} from "../../app/query/queryKeys.ts";
import {useCompany} from "../../contexts/CompanyContext.tsx";
import {apiErrorMessage, isNotFound} from "../../utils/apiError.ts";
import {notifyError} from "../../utils/notify.ts";
import {describeAiError} from "./aiErrors.ts";
import {dropFromHistory, refreshHistory} from "./historyCache.ts";
import {ASSISTANT_STATUS_KEY} from "./useAiAssistant.ts";

export type DraftState = {status: "pending" | "saving" | "done" | "discarded" | "error"; receiptId?: number; receiptNumber?: string; error?: string};
export type Entry = ChatMessage & {
    id: number; drafts?: PaymentDraft[]; charts?: AssistantChart[]; draftStates?: DraftState[]; failed?: boolean; retryable?: boolean;
    conversationId?: number;
    /** Venía del historial y había dejado un pago por confirmar, que no se guarda. */
    unkeptDraft?: boolean;
};

const MAX_HISTORY = 30;
const MAX_LENGTH = 4000;

/**
 * La conversación con Aula que está a la vista, la misma en el asistente flotante y en la pantalla Aula IA. Vive en la
 * caché de consultas, por organización: sigue ahí al volver y se borra con la sesión; además queda una semana en el
 * historial. `range` son las fechas que muestra la pantalla, para las preguntas que no las digan.
 */
export const useAulaChat = (range?: {from: string; to: string}) => {
    const {rnc} = useCompany();
    const queryClient = useQueryClient();
    const key = ["assistant", "conversation", rnc] as const;
    const {data: entries} = useQuery<Entry[]>({
        queryKey: key,
        queryFn: () => queryClient.getQueryData<Entry[]>(key) ?? [],
        initialData: [],
        staleTime: Infinity,
        gcTime: Infinity,
    });
    const setEntries = (update: (current: Entry[]) => Entry[]) => queryClient.setQueryData<Entry[]>(key, (current) => update(current ?? []));
    const conversationId = entries.reduce<number | undefined>((id, entry) => entry.conversationId ?? id, undefined);
    // Con un pago registrándose no se cambia de conversación: su resultado se perdería de vista
    const registering = (current: Entry[]) => current.some((entry) => entry.draftStates?.some((state) => state.status === "saving"));
    const openingKey = ["assistant", "opening", rnc] as const;

    // Una respuesta tardía solo entra si su pregunta sigue en la conversación: no tras borrarla, salir o cambiar de colegio
    const answer = (history: Entry[], entry: Entry) => setEntries((current) =>
        current.some(({id}) => id === history[history.length - 1]?.id) ? [...current, entry] : current);

    const send = useMutation({
        mutationKey: key,
        mutationFn: ({history, range, conversationId}: {history: Entry[]; range?: {from: string; to: string}; conversationId?: number}) =>
            AssistantService.instance.chat(
                history.filter((entry) => !entry.failed).slice(-MAX_HISTORY).map(({role, content}) => ({role, content: content.slice(0, MAX_LENGTH)})),
                range, conversationId),
        onSuccess: (reply, {history}) => {
            answer(history, {
                id: Date.now(), role: "assistant", content: reply.reply, conversationId: reply.conversationId,
                drafts: reply.drafts, charts: reply.charts, draftStates: reply.drafts.map(() => ({status: "pending"})),
            });
            void refreshHistory(queryClient, rnc);
        },
        onError: (error, {history}) => {
            const notice = describeAiError(error, "No pude responder. Intenta de nuevo.");
            // Con la IA apagada el asistente desaparece sin esperar a recargar la página.
            if (notice.code === "AI_DISABLED") {
                queryClient.setQueryData<AssistantStatus>(ASSISTANT_STATUS_KEY, {enabled: false, providers: []});
                return;
            }
            answer(history, {id: Date.now(), role: "assistant", failed: true, retryable: notice.retryable, content: notice.message});
        },
    });
    // La respuesta puede llegar después de salir de la pantalla y volver
    const pending = useIsMutating({mutationKey: key}) > 0;

    /**
     * Muestra una conversación del historial para seguirla. `seen` es lo último que había a la vista al pedirla: si ya
     * hay otra cosa (una pregunta nueva mientras cargaba) o un pago registrándose, no se pisa.
     */
    const open = (conversation: Conversation, seen?: Entry) => setEntries((current) => current[current.length - 1]?.id !== seen?.id || registering(current)
        ? current
        : conversation.entries.map((entry, index) => ({
            id: -(conversation.id * 1000 + index), role: entry.role, content: entry.content, charts: entry.charts ?? undefined,
            unkeptDraft: entry.draft, conversationId: conversation.id,
        })));
    const opening = useMutation({
        mutationKey: openingKey,
        mutationFn: (id: number) => AssistantService.instance.conversation(id),
        onMutate: () => entries[entries.length - 1],
        onSuccess: (conversation, _, seen) => open(conversation, seen),
        onError: (error, id) => {
            notifyError(apiErrorMessage(error, "No se pudo abrir la conversación."));
            if (isNotFound(error)) dropFromHistory(queryClient, rnc, id);
        },
    });
    // La apertura se pidió quizá desde la otra vista (flotante o pantalla): las dos esperan
    const loading = useIsMutating({mutationKey: openingKey}) > 0;

    const ask = (text: string) => {
        const content = text.trim();
        if (!content || pending || loading) return false;
        const next: Entry[] = [...entries, {id: Date.now(), role: "user", content}];
        setEntries(() => next);
        send.mutate({history: next, range, conversationId});
        return true;
    };

    /** Vuelve a enviar la conversación sin el aviso de error. */
    const retry = () => {
        if (pending) return;
        const history = entries.filter((entry) => !entry.failed);
        setEntries(() => history);
        send.mutate({history, range, conversationId});
    };

    const reset = () => setEntries(() => []);

    /** Sigue una conversación del historial. La que ya está a la vista no se vuelve a cargar: conserva sus pagos por confirmar. */
    const load = (id: number) => {
        if (id !== conversationId) opening.mutate(id);
    };

    const updateDraft = (entryId: number, index: number, state: DraftState) => setEntries((current) => current.map((entry) =>
        entry.id === entryId ? {...entry, draftStates: entry.draftStates?.map((value, position) => position === index ? state : value)} : entry));

    const confirmDraft = async (entryId: number, index: number, draft: PaymentDraft) => {
        updateDraft(entryId, index, {status: "saving"});
        try {
            const saved = await ReceiptService.instance.register({
                studentId: draft.studentId, method: draft.method, reference: draft.reference, amount: draft.total,
                allocations: draft.lines.map((line) => ({invoiceId: line.invoiceId, amount: line.amount})),
            });
            updateDraft(entryId, index, {status: "done", receiptId: saved.receipt.id, receiptNumber: saved.receipt.number});
            [queryKeys.invoices.all, queryKeys.payments.all, queryKeys.accounts.all, queryKeys.enrollments.all, queryKeys.dashboard.all]
                .forEach((queryKey) => void queryClient.invalidateQueries({queryKey}));
        } catch (error) {
            updateDraft(entryId, index, {status: "error", error: (error as {message?: string})?.message ?? "No se pudo registrar el pago."});
        }
    };

    const busy = pending || loading || registering(entries);

    return {entries, conversationId, pending, loading, busy, ask, retry, reset, load, updateDraft, confirmDraft};
};
