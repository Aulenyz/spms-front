import {InfiniteData, QueryClient} from "@tanstack/react-query";
import {AssistantService, ConversationPage, ConversationSummary} from "../../services/assistant/AssistantService.ts";

export const conversationsKey = (rnc: string | undefined) => ["assistant", "conversations", rnc] as const;

type History = InfiniteData<ConversationPage, ConversationSummary | undefined>;

/**
 * Tras guardar una pregunta, su conversación pasa a encabezar la lista. Se pide solo lo más reciente y se pone delante
 * de lo ya leído: ni se releen las demás páginas ni la lista salta de sitio.
 */
export const refreshHistory = async (queryClient: QueryClient, rnc: string | undefined) => {
    const queryKey = conversationsKey(rnc);
    // Con la lista a medio leer (o sin leer) no hay dónde insertar: se vuelve a pedir
    if (!queryClient.getQueryData<History>(queryKey)) return queryClient.invalidateQueries({queryKey});
    const head = await AssistantService.instance.conversations().catch(() => null);
    if (!head) return;
    const newest = new Set(head.content.map((one) => one.id));
    queryClient.setQueryData<History>(queryKey, (data) => data && {
        ...data,
        pages: data.pages.map((page, index) => {
            const content = page.content.filter((one) => !newest.has(one.id));
            return {...page, content: index === 0 ? [...head.content, ...content] : content};
        }),
    });
};

/** Quita la conversación de las páginas ya leídas, sin volver a pedirlas. */
export const dropFromHistory = (queryClient: QueryClient, rnc: string | undefined, id: number) => {
    const queryKey = conversationsKey(rnc);
    const data = queryClient.setQueryData<History>(queryKey, (current) => current && {
        ...current, pages: current.pages.map((page) => ({...page, content: page.content.filter((one) => one.id !== id)})),
    });
    // Sin nada a la vista pero con más por leer no hay desde dónde seguir: se empieza de nuevo
    if (data && data.pages.every((page) => page.content.length === 0) && !data.pages[data.pages.length - 1]?.last)
        void queryClient.resetQueries({queryKey});
};
