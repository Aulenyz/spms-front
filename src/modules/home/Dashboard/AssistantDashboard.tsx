import {FormEvent, KeyboardEvent, useEffect, useRef, useState, useSyncExternalStore} from "react";
import {createPortal} from "react-dom";
import {useMutation, useQueryClient} from "@tanstack/react-query";
import {currentTone} from "../../../components/overlay/currentTone.ts";
import {Drawer} from "../../../components/overlay/Drawer.tsx";
import {IconButton} from "../../../components/ui/Button.tsx";
import {LoadError} from "../../../components/ui/feedback/LoadError.tsx";
import {EmptyState} from "../../../components/ui/feedback/EmptyState.tsx";
import {SkeletonRows} from "../../../components/ui/Skeleton.tsx";
import {useAuthContext} from "../../../contexts/AuthContext.tsx";
import {useCompany} from "../../../contexts/CompanyContext.tsx";
import {DashboardChart, DashboardTag, DateSpan, defaultPeriod, spanText} from "../../../domain/dashboard/Dashboard.ts";
import {AuthorityKey} from "../../../domain/model/user/authorities.ts";
import {StorageItem} from "../../../domain/types/StorageItem.ts";
import {AssistantChart, AssistantService} from "../../../services/assistant/AssistantService.ts";
import {apiErrorMessage, isNotFound} from "../../../utils/apiError.ts";
import {LocalStorage} from "../../../utils/LocalStorage.ts";
import {notifyError} from "../../../utils/notify.ts";
import {AulaLogo} from "../../assistant/AulaLogo.tsx";
import {ChatEntries} from "../../assistant/ChatEntries.tsx";
import {ConversationHistory} from "../../assistant/ConversationHistory.tsx";
import {useAssistantStatus} from "../../assistant/useAiAssistant.ts";
import {dropFromHistory} from "../../assistant/historyCache.ts";
import {useAulaChat} from "../../assistant/useAulaChat.ts";
import {ChartCard} from "./ChartCard.tsx";
import {useDashboardFilters} from "./useDashboard.ts";

const SUGGESTIONS: {icon: string; tag?: DashboardTag; text: string}[] = [
    {icon: "fa-scale-balanced", tag: "finance", text: "Compara lo cobrado en este período con el anterior"},
    {icon: "fa-chart-column", tag: "finance", text: "Gráfica de lo facturado contra lo cobrado del año escolar"},
    {icon: "fa-user-check", tag: "attendance", text: "Compara la asistencia de esta semana con la semana pasada"},
    {icon: "fa-graduation-cap", tag: "academic", text: "¿Qué cursos tienen el promedio más bajo? Hazme la gráfica"},
    {icon: "fa-user-plus", tag: "enrollment", text: "¿Cuántas inscripciones y retiros hay frente al período anterior?"},
    {icon: "fa-envelope-open-text", text: "Redacta un recordatorio de pago amable para las familias"},
];

const MAX_SLICES = 6;

/** La gráfica de Aula con el mismo aspecto que las del dashboard. */
const toDashboardChart = (chart: AssistantChart): DashboardChart => ({
    code: "assistant",
    title: chart.title,
    // Con demasiadas partes una dona no se lee
    type: chart.type === "lineas" ? "LINE" : chart.type === "torta" && chart.labels.length <= MAX_SLICES ? "DOUGHNUT" : "BAR",
    unit: chart.unit ?? "NUMBER",
    step: null,
    upright: chart.overTime,
    labels: chart.labels,
    series: chart.series,
});

const WIDE_SCREEN = "(min-width: 1280px)";

/** En pantallas anchas el historial es un menú al lado; montar una sola vista evita pedir lo que no se ve. */
const useWideScreen = () => useSyncExternalStore(
    (notify) => {
        const media = window.matchMedia(WIDE_SCREEN);
        media.addEventListener("change", notify);
        return () => media.removeEventListener("change", notify);
    },
    () => window.matchMedia(WIDE_SCREEN).matches,
);

/** La conversación y su historial. `period` es el período escolar actual, al que se refiere lo que no diga fechas. */
const Conversation = ({period, tags}: {period?: DateSpan; tags?: DashboardTag[]}) => {
    const {current} = useAuthContext();
    const {rnc} = useCompany();
    const queryClient = useQueryClient();
    const firstName = current?.info?.firstname?.trim().split(/\s+/)[0];
    const chat = useAulaChat("dashboard", period);
    const wide = useWideScreen();
    // El menú del historial abre al lado y se recuerda cómo quedó; el panel del teléfono empieza siempre cerrado
    const [docked, setDocked] = useState(() => !LocalStorage.getOr(StorageItem.AssistantHistoryClosed, false));
    const [showDrawer, setShowDrawer] = useState(false);
    const historyOpen = wide ? docked : showDrawer;
    const showHistory = (open: boolean) => {
        if (!wide) return setShowDrawer(open);
        setDocked(open);
        LocalStorage.set(StorageItem.AssistantHistoryClosed, !open);
    };
    const opening = useMutation({
        mutationFn: (id: number) => AssistantService.instance.conversation(id),
        onMutate: () => chat.entries[chat.entries.length - 1],
        onSuccess: (conversation, _, seen) => chat.open(conversation, seen),
        onError: (error, id) => {
            notifyError(apiErrorMessage(error, "No se pudo abrir la conversación."));
            if (isNotFound(error)) dropFromHistory(queryClient, rnc, id);
        },
    });
    const busy = chat.pending || chat.saving || opening.isPending;
    const [input, setInput] = useState("");
    const listRef = useRef<HTMLDivElement>(null);
    const count = chat.entries.length;

    // La última pregunta queda arriba, con su respuesta y sus gráficas debajo
    useEffect(() => {
        const questions = listRef.current?.querySelectorAll('[data-role="user"]');
        questions?.[questions.length - 1]?.scrollIntoView({behavior: "smooth", block: "start"});
    }, [count, chat.conversationId]);

    const ask = (text: string) => {
        if (!opening.isPending && chat.ask(text)) setInput("");
    };

    const openConversation = (id: number) => {
        setShowDrawer(false);
        // La que está a la vista no se vuelve a cargar: conserva sus pagos por confirmar
        if (id !== chat.conversationId) opening.mutate(id);
    };

    const history = (
        <ConversationHistory currentId={chat.conversationId} disabled={busy} onOpen={openConversation}
                             onDeleted={(id) => id === chat.conversationId && chat.reset()}/>
    );

    const onSubmit = (event: FormEvent) => {
        event.preventDefault();
        ask(input);
    };

    const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
        if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            ask(input);
        }
    };

    return (
        <>
            <div className="mx-auto flex min-h-[calc(100vh-200px)] w-full max-w-4xl flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold" style={{color: "var(--text-secondary)"}}>
                        {period && <>Período actual: {spanText(period)}</>}
                    </p>
                    <div className="ms-auto flex flex-wrap items-center gap-2">
                        {count > 0 && (
                            <button type="button" className="btn btn-sm" onClick={chat.reset} disabled={busy}>
                                <i className="fa fa-rotate-left" aria-hidden="true"/>Nueva conversación
                            </button>
                        )}
                        <button type="button" className="btn btn-sm" aria-expanded={historyOpen} onClick={() => showHistory(!historyOpen)}>
                            <i className="fa fa-clock-rotate-left" aria-hidden="true"/>Historial
                        </button>
                    </div>
                </div>

                {count === 0 && (
                    <>
                        <section data-tone="violet" className="flex flex-col items-center gap-3 rounded-[24px] p-6 text-center text-white sm:p-9"
                                 style={{background: "linear-gradient(135deg, var(--hero-from), var(--hero-to))"}}>
                            <span className="flex h-20 w-20 items-center justify-center rounded-full bg-white">
                                <AulaLogo size={56}/>
                            </span>
                            <h2 className="text-xl font-extrabold sm:text-2xl" style={{color: "inherit"}}>
                                {firstName ? `${firstName}, ¿qué` : "¿Qué"} quieres comparar hoy?
                            </h2>
                            <p className="max-w-xl text-sm">
                                Pregunta por cobros, inscripciones, asistencia o notas y la gráfica aparece aquí mismo.
                                También explico cifras y redacto mensajes.
                            </p>
                        </section>
                        <ul className="grid gap-3 sm:grid-cols-2" aria-label="Preguntas sugeridas">
                            {SUGGESTIONS.filter((suggestion) => !suggestion.tag || !tags || tags.includes(suggestion.tag)).map((suggestion) => (
                                <li key={suggestion.text} className="flex">
                                    <button type="button" onClick={() => ask(suggestion.text)}
                                            className="surface-card flex w-full items-center gap-3 p-4 text-start transition-transform duration-200 hover:-translate-y-0.5">
                                        <span className="dash-icon" aria-hidden="true"><i className={`fa ${suggestion.icon}`}/></span>
                                        <span className="text-sm font-semibold" style={{color: "var(--text-primary)"}}>{suggestion.text}</span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </>
                )}

                <div ref={listRef} className="space-y-4 text-sm leading-6 [&_[data-role=user]]:scroll-mt-24" aria-live="polite">
                    <ChatEntries chat={chat} locked={opening.isPending} renderChart={(chart) => chart.labels.length > 0 && <ChartCard chart={toDashboardChart(chart)}/>}/>
                </div>

                <div className="sticky bottom-3 z-10 mt-auto rounded-[22px] border border-line bg-surface p-2 shadow-soft">
                    <form onSubmit={onSubmit} className="flex items-end gap-2">
                        <textarea rows={1} maxLength={4000} value={input} onKeyDown={onKeyDown}
                                  onChange={(event) => setInput(event.target.value)} placeholder="Pregunta o pide una comparación…"
                                  className="textarea max-h-40 min-h-[44px] flex-1 resize-none border-0 bg-transparent text-sm" aria-label="Mensaje"/>
                        <button type="submit" className="btn btn-primary h-11 w-11 rounded-full p-0" disabled={!input.trim() || chat.pending || opening.isPending}
                                aria-label="Enviar">
                            <i className="fa fa-paper-plane" aria-hidden="true"/>
                        </button>
                    </form>
                    <p className="px-3 text-center text-xs" style={{color: "var(--text-tertiary)"}}>
                        Aula puede equivocarse: revisa sus respuestas antes de usarlas.
                    </p>
                </div>
            </div>
            {wide ? docked && createPortal(
                // Fuera del contenido para ocupar la ventana de arriba abajo; la página le deja sitio (ver index.css)
                <aside aria-label="Historial" data-tone={currentTone()} className="app-side-panel">
                    <div className="flex items-center justify-between gap-2">
                        <h2 className="text-base font-extrabold" style={{color: "var(--text-primary)"}}>Historial</h2>
                        <IconButton icon="fa-xmark" size="sm" label="Cerrar historial" onClick={() => showHistory(false)}/>
                    </div>
                    {history}
                </aside>,
                document.body,
            ) : <Drawer open={showDrawer} onOpenChange={setShowDrawer} title="Historial" className="w-[360px]">{history}</Drawer>}
        </>
    );
};

/** Aula IA: preguntas y comparativos en lenguaje corriente, con las gráficas dibujadas al momento. */
export const AssistantDashboard = () => {
    const {hasAuthority} = useAuthContext();
    const status = useAssistantStatus();
    // El período actual sale del dashboard, que pide su propio permiso
    const dated = hasAuthority(AuthorityKey.DASHBOARD_VIEW);
    const filtersQuery = useDashboardFilters(dated);
    const filters = filtersQuery.data;
    const period = filters ? defaultPeriod(filters.periods ?? [], filters.today) ?? undefined : undefined;

    return (
        <>
            <h1 className="sr-only">Aula IA</h1>
            {status.isPending || (dated && filtersQuery.isPending) ? <SkeletonRows rows={3}/>
                : status.isError ? (
                    <LoadError title="No se pudo cargar el asistente" error={status.error} onRetry={() => void status.refetch()}/>
                ) : !status.data.enabled ? (
                    <EmptyState title="El asistente no está disponible" icon="fa-wand-magic-sparkles"
                                description="La inteligencia artificial está apagada o sin configurar en este colegio."/>
                ) : <Conversation period={period} tags={filters?.tags}/>}
        </>
    );
};
