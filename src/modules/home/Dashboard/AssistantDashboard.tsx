import {FormEvent, KeyboardEvent, useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore} from "react";
import {createPortal} from "react-dom";
import {useQuery} from "@tanstack/react-query";
import {currentTone} from "../../../components/overlay/currentTone.ts";
import {Drawer} from "../../../components/overlay/Drawer.tsx";
import {IconButton} from "../../../components/ui/Button.tsx";
import {LoadError} from "../../../components/ui/feedback/LoadError.tsx";
import {EmptyState} from "../../../components/ui/feedback/EmptyState.tsx";
import {SkeletonRows} from "../../../components/ui/Skeleton.tsx";
import {useAuthContext} from "../../../contexts/AuthContext.tsx";
import {DashboardChart, DashboardTag, DateSpan, defaultPeriod} from "../../../domain/dashboard/Dashboard.ts";
import {AuthorityKey} from "../../../domain/model/user/authorities.ts";
import {StorageItem} from "../../../domain/types/StorageItem.ts";
import {AssistantChart, AssistantService} from "../../../services/assistant/AssistantService.ts";
import {LocalStorage} from "../../../utils/LocalStorage.ts";
import {ChatEntries} from "../../assistant/ChatEntries.tsx";
import {ConversationHistory} from "../../assistant/ConversationHistory.tsx";
import {useAssistantStatus} from "../../assistant/useAiAssistant.ts";
import {useAulaChat} from "../../assistant/useAulaChat.ts";
import {TOPBAR_ACTIONS_ID} from "../../shared/main/topbarActions.ts";
import {ChartCard} from "./ChartCard.tsx";
import {useDashboardFilters} from "./useDashboard.ts";

const SUGGESTION_COUNT = 3;

/** Las preguntas que se ofrecen cuando la IA no puede proponer las suyas. */
const SUGGESTIONS: {tag?: DashboardTag; text: string}[] = [
    {tag: "finance", text: "Compara lo cobrado en este período con el anterior"},
    {tag: "finance", text: "Gráfica de lo facturado contra lo cobrado del año escolar"},
    {tag: "attendance", text: "Compara la asistencia de esta semana con la semana pasada"},
    {tag: "academic", text: "¿Qué cursos tienen el promedio más bajo? Hazme la gráfica"},
    {tag: "enrollment", text: "¿Cuántas inscripciones y retiros hay frente al período anterior?"},
    {text: "Redacta un recordatorio de pago amable para las familias"},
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
    const firstName = current?.info?.firstname?.trim().split(/\s+/)[0];
    const chat = useAulaChat(period);
    const wide = useWideScreen();
    // El menú del historial abre al lado y se recuerda cómo quedó; el panel del teléfono empieza siempre cerrado
    const [docked, setDocked] = useState(() => !LocalStorage.getOr(StorageItem.AssistantHistoryClosed, false));
    const [showDrawer, setShowDrawer] = useState(false);
    const historyOpen = wide ? docked : showDrawer;
    const [topbar, setTopbar] = useState<HTMLElement | null>(null);
    useLayoutEffect(() => setTopbar(document.getElementById(TOPBAR_ACTIONS_ID)), []);
    // Al abrir o cerrar el menú al lado, el botón usado desaparece: el foco pasa al que queda
    const moveFocus = useRef(false);
    const takeFocus = useCallback((button: HTMLButtonElement | null) => {
        if (!button || !moveFocus.current) return;
        moveFocus.current = false;
        button.focus();
    }, []);
    const showHistory = (open: boolean) => {
        if (!wide) return setShowDrawer(open);
        moveFocus.current = true;
        setDocked(open);
        LocalStorage.set(StorageItem.AssistantHistoryClosed, !open);
    };
    const [input, setInput] = useState("");
    const listRef = useRef<HTMLDivElement>(null);
    const count = chat.entries.length;

    const suggested = useQuery({
        queryKey: ["assistant", "suggestions"],
        queryFn: ({signal}) => AssistantService.instance.withSignal(signal).suggestions(),
        enabled: count === 0,
        staleTime: 60 * 60 * 1000,
        retry: false,
        meta: {silent: true},
    });
    const questions = suggested.data?.questions?.length ? suggested.data.questions.slice(0, SUGGESTION_COUNT)
        : SUGGESTIONS.filter((suggestion) => !suggestion.tag || !tags || tags.includes(suggestion.tag))
            .slice(0, SUGGESTION_COUNT).map((suggestion) => suggestion.text);

    // La última pregunta queda arriba, con su respuesta y sus gráficas debajo
    useEffect(() => {
        const questions = listRef.current?.querySelectorAll('[data-role="user"]');
        questions?.[questions.length - 1]?.scrollIntoView({behavior: "smooth", block: "start"});
    }, [count, chat.conversationId]);

    const ask = (text: string) => {
        if (chat.ask(text)) setInput("");
    };

    // En el teléfono, elegir en el menú lo cierra
    const history = (
        <ConversationHistory currentId={chat.conversationId} disabled={chat.busy}
                             onNew={() => {
                                 setShowDrawer(false);
                                 chat.reset();
                             }}
                             onOpen={(id) => {
                                 setShowDrawer(false);
                                 chat.load(id);
                             }}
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
            {/* El menú abierto trae su propio botón; cerrado, se abre desde la barra superior */}
            {topbar && !(wide && docked) && createPortal(
                <button ref={takeFocus} type="button" className="icon-button" aria-label="Historial" title="Historial"
                        aria-expanded={historyOpen} onClick={() => showHistory(!historyOpen)}>
                    <i className="fa fa-table-columns" aria-hidden="true"/>
                </button>,
                topbar,
            )}
            <div className="mx-auto flex min-h-[calc(100vh-200px)] w-full max-w-4xl flex-col gap-4">
                {/* Con el menú a la vista, «Chat nuevo» está dentro */}
                {count > 0 && !historyOpen && (
                    <button type="button" className="btn btn-sm self-end" onClick={chat.reset} disabled={chat.busy}>
                        <i className="fa fa-pen-to-square" aria-hidden="true"/>Chat nuevo
                    </button>
                )}

                {count === 0 && (
                    <div className="flex max-w-[95%] flex-col items-start gap-2 text-sm leading-6" style={{color: "var(--text-primary)"}}>
                        <div className="space-y-1.5 rounded-2xl rounded-bl-md border border-line bg-surface px-3.5 py-2">
                            <p className="font-semibold">{firstName ? `${firstName}, ¿qué` : "¿Qué"} quieres comparar hoy?</p>
                            <p>Por ejemplo, puedes preguntarme:</p>
                        </div>
                        {suggested.isLoading ? <div className="w-full max-w-md"><SkeletonRows rows={SUGGESTION_COUNT}/></div> : (
                            <ul className="flex flex-col items-start gap-2" aria-label="Preguntas sugeridas">
                                {questions.map((question) => (
                                    <li key={question}>
                                        <button type="button" onClick={() => ask(question)}
                                                className="rounded-2xl border border-line bg-surface px-3.5 py-2 text-start font-semibold hover:bg-surface-soft"
                                                style={{color: "var(--accent)"}}>
                                            {question}
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                )}

                <div ref={listRef} className="space-y-4 text-sm leading-6 [&_[data-role=user]]:scroll-mt-24" aria-live="polite">
                    <ChatEntries chat={chat} locked={chat.loading} renderChart={(chart) => chart.labels.length > 0 && <ChartCard chart={toDashboardChart(chart)}/>}/>
                </div>

                {/* El fondo de la página evita que la conversación se lea detrás del aviso al desplazarse */}
                <div className="sticky bottom-0 z-10 mt-auto space-y-2 pb-3" style={{background: "var(--app-bg)"}}>
                    <form onSubmit={onSubmit} className="flex items-end gap-2 rounded-[22px] border border-line bg-surface p-2 shadow-soft">
                        <textarea rows={1} maxLength={4000} value={input} onKeyDown={onKeyDown}
                                  onChange={(event) => setInput(event.target.value)} placeholder="Pregunta o pide una comparación…"
                                  className="textarea max-h-40 min-h-[44px] flex-1 resize-none border-0 bg-transparent text-sm" aria-label="Mensaje"/>
                        <button type="submit" className="btn btn-primary h-11 w-11 rounded-full p-0" disabled={!input.trim() || chat.pending || chat.loading}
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
                        <IconButton ref={takeFocus} icon="fa-table-columns" size="sm" label="Cerrar historial" onClick={() => showHistory(false)}/>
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
