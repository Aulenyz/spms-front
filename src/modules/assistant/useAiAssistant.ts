import {useCallback, useState} from "react";
import {useQuery, useQueryClient} from "@tanstack/react-query";
import {AssistantService, AssistantStatus} from "../../services/assistant/AssistantService.ts";
import {AiNotice, describeAiError} from "./aiErrors.ts";

export const ASSISTANT_STATUS_KEY = ["assistant", "status"] as const;

/** Estado compartido del asistente (una sola consulta para toda la app). */
export const useAssistantStatus = (enabled = true) => useQuery({
    queryKey: ASSISTANT_STATUS_KEY,
    queryFn: ({signal}) => AssistantService.instance.withSignal(signal).status(),
    enabled,
    staleTime: Infinity,
    meta: {silent: true},
});

/**
 * Para los botones "Sugerir": si la IA está activa y el último aviso de error. Un AI_DISABLED apaga la IA en
 * toda la app sin esperar a recargar; los demás errores quedan como aviso del formulario.
 */
export const useAiAssistant = (options: {enabled?: boolean} = {}) => {
    const queryClient = useQueryClient();
    const {data} = useAssistantStatus(options.enabled ?? true);
    const [notice, setNotice] = useState<AiNotice | null>(null);

    const report = useCallback((error: unknown, fallback = "No se pudo generar la sugerencia."): AiNotice => {
        const next = describeAiError(error, fallback);
        if (next.code === "AI_DISABLED") {
            queryClient.setQueryData<AssistantStatus>(ASSISTANT_STATUS_KEY, {enabled: false, providers: []});
        }
        setNotice(next);
        return next;
    }, [queryClient]);

    const clear = useCallback(() => setNotice(null), []);

    return {enabled: Boolean(data?.enabled), notice, report, clear};
};
