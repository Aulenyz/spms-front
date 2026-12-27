import {useState} from "react";
import {useMutation, useQuery, useQueryClient} from "@tanstack/react-query";
import {ConfirmDialog} from "../../components/overlay/ConfirmDialog.tsx";
import {IconButton} from "../../components/ui/Button.tsx";
import {LoadError} from "../../components/ui/feedback/LoadError.tsx";
import {SkeletonRows} from "../../components/ui/Skeleton.tsx";
import {useCompany} from "../../contexts/CompanyContext.tsx";
import {AssistantService, ConversationSummary} from "../../services/assistant/AssistantService.ts";
import {apiErrorMessage, isNotFound} from "../../utils/apiError.ts";
import {notifyError} from "../../utils/notify.ts";
import {conversationsKey} from "./useAulaChat.ts";

const day = (value: string) => new Date(value).toLocaleDateString("es-DO", {day: "numeric", month: "short"});

/** Las conversaciones guardadas de la persona; cada una se borra una semana después de empezar. */
export const ConversationHistory = ({currentId, disabled, onOpen, onDeleted}: {
    currentId?: number;
    disabled: boolean;
    onOpen: (id: number) => void;
    onDeleted: (id: number) => void;
}) => {
    const {rnc} = useCompany();
    const queryClient = useQueryClient();
    const [removing, setRemoving] = useState<ConversationSummary | null>(null);
    const list = useQuery({
        queryKey: conversationsKey(rnc),
        queryFn: ({signal}) => AssistantService.instance.withSignal(signal).conversations(),
        meta: {silent: true},
    });
    const remove = useMutation({
        mutationFn: ({id}: ConversationSummary) => AssistantService.instance.deleteConversation(id),
        onSuccess: (_, {id}) => onDeleted(id),
        onError: (error, {id}) => {
            // Ya había vencido o se borró desde otro equipo
            if (isNotFound(error)) onDeleted(id);
            else notifyError(apiErrorMessage(error, "No se pudo borrar la conversación."));
        },
        onSettled: () => {
            setRemoving(null);
            return queryClient.invalidateQueries({queryKey: conversationsKey(rnc)});
        },
    });

    return (
        <div className="flex min-h-0 flex-1 flex-col gap-2">
            {list.isPending ? <SkeletonRows rows={3}/>
                : list.isError ? <LoadError title="No se pudo cargar el historial" error={list.error} onRetry={() => void list.refetch()}/>
                    : list.data.length === 0 ? (
                        <p className="text-sm" style={{color: "var(--text-secondary)"}}>Aún no hay conversaciones guardadas.</p>
                    ) : (
                        <ul className="min-h-0 space-y-1 overflow-y-auto" aria-label="Conversaciones guardadas">
                            {list.data.map((conversation) => (
                                <li key={conversation.id} className="flex items-center gap-1">
                                    <button type="button" disabled={disabled} onClick={() => onOpen(conversation.id)}
                                            aria-current={conversation.id === currentId ? "true" : undefined}
                                            className="min-w-0 flex-1 rounded-xl px-3 py-2 text-start hover:bg-surface-muted aria-[current=true]:bg-accent-soft">
                                        <span className="line-clamp-2 break-words text-sm font-semibold" style={{color: "var(--text-primary)"}}>{conversation.title}</span>
                                        <span className="block text-xs" style={{color: "var(--text-tertiary)"}}>
                                            {day(conversation.updatedAt)} · se borra el {day(conversation.expiresAt)}
                                        </span>
                                    </button>
                                    <IconButton icon="fa-trash" size="sm" label={`Borrar «${conversation.title}»`} className="shrink-0"
                                                disabled={disabled} onClick={() => setRemoving(conversation)}/>
                                </li>
                            ))}
                        </ul>
                    )}
            <p className="text-xs" style={{color: "var(--text-tertiary)"}}>Se guardan 7 días y solo tú las ves.</p>
            <ConfirmDialog isOpen={removing !== null} title="Borrar conversación" confirmLabel="Borrar" loading={remove.isPending}
                           description={removing ? `Se borrará «${removing.title}» y no se puede recuperar.` : ""}
                           onConfirm={() => removing && remove.mutate(removing)} onCancel={() => setRemoving(null)}/>
        </div>
    );
};
