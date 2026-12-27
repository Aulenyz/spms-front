import {FormEvent, KeyboardEvent, useEffect, useRef, useState} from "react";
import {useLocation} from "react-router-dom";
import {useAuthContext} from "../../contexts/AuthContext.tsx";
import {AulaLogo} from "./AulaLogo.tsx";
import {AulaChart} from "./AulaChart.tsx";
import {ChatEntries} from "./ChatEntries.tsx";
import {useAssistantStatus} from "./useAiAssistant.ts";
import {useAulaChat} from "./useAulaChat.ts";
import {ConnectAiPanel} from "./connector/ConnectAiPanel.tsx";

/** Burbuja flotante con el asistente de la organización actual. */
export const AssistantChat = () => {
    const {current} = useAuthContext();
    const firstName = current?.info?.firstname?.trim().split(/\s+/)[0];
    const {pathname} = useLocation();
    const [open, setOpen] = useState(false);
    /** «connect» muestra, dentro del mismo panel, cómo conectar Aula a la IA propia de la persona. */
    const [view, setView] = useState<"chat" | "connect">("chat");
    const [input, setInput] = useState("");
    const scrollRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLTextAreaElement>(null);

    const statusQuery = useAssistantStatus();
    const chat = useAulaChat("bubble");
    const {entries} = chat;

    useEffect(() => {
        scrollRef.current?.scrollTo({top: scrollRef.current.scrollHeight, behavior: "smooth"});
    }, [entries, open]);

    useEffect(() => {
        if (open) inputRef.current?.focus();
    }, [open]);

    const ask = (text: string) => {
        if (chat.ask(text)) setInput("");
    };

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

    // En Dashboard IA la conversación ya ocupa la pantalla
    if (!statusQuery.data?.enabled || pathname.startsWith("/dashboard-ia")) return null;

    return (
        <div className="no-print fixed bottom-5 right-5 z-sidebar flex flex-col items-end gap-3">
            {open && (
                <section role="dialog" aria-label="Aula, asistente de Aulenyx"
                         className="flex h-[min(620px,calc(100vh-110px))] w-[min(420px,calc(100vw-32px))] flex-col overflow-hidden rounded-[22px] border"
                         style={{borderColor: "var(--border-soft)", background: "var(--surface)", boxShadow: "0 24px 60px rgba(15, 23, 42, 0.22)"}}>
                    <header className="flex items-center gap-3 border-b px-4 py-3" style={{borderColor: "var(--border-soft)"}}>
                        {view === "connect" ? (
                            <button type="button" className="row-action" title="Volver al chat" aria-label="Volver al chat" onClick={() => setView("chat")}>
                                <i className="fa fa-arrow-left"/>
                            </button>
                        ) : <AulaLogo size={36}/>}
                        <div className="min-w-0 flex-1">
                            <strong className="block text-sm" style={{color: "var(--text-primary)"}}>
                                {view === "connect" ? "Conecta Aula a tu IA" : "Aula IA"}
                            </strong>
                            {view === "connect" && <span className="text-xs" style={{color: "var(--text-tertiary)"}}>Conector MCP de Aulenyx</span>}
                        </div>
                        {view === "chat" && entries.length > 0 && (
                            <button type="button" className="row-action" title="Nueva conversación" aria-label="Nueva conversación"
                                    onClick={chat.reset} disabled={chat.pending}>
                                <i className="fa fa-rotate-left"/>
                            </button>
                        )}
                        <button type="button" className="row-action" title="Cerrar" aria-label="Cerrar Aula" onClick={() => setOpen(false)}>
                            <i className="fa fa-xmark"/>
                        </button>
                    </header>

                    {view === "chat" && (
                        <button type="button" onClick={() => setView("connect")}
                                className="flex items-center gap-2 border-b px-4 py-2 text-start text-xs font-semibold hover:bg-surface-soft"
                                style={{borderColor: "var(--border-soft)", color: "var(--text-secondary)"}}>
                            <i className="fa fa-plug" style={{color: "var(--accent)"}} aria-hidden="true"/>
                            <span className="min-w-0 flex-1">Usa Aula desde Claude, ChatGPT y otras IA</span>
                            <span style={{color: "var(--accent)"}}>Conectar <i className="fa fa-arrow-right ms-1" aria-hidden="true"/></span>
                        </button>
                    )}

                    {view === "connect" && (
                        <div className="flex-1 overflow-y-auto px-4 py-4"><ConnectAiPanel/></div>
                    )}

                    {view === "chat" && (
                        <>
                            <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4 text-sm leading-6" aria-live="polite">
                                {entries.length === 0 && (
                                    <div className="space-y-1">
                                        <p className="text-base font-semibold" style={{color: "var(--text-primary)"}}>
                                            Hola{firstName && `, ${firstName}`}
                                        </p>
                                        <p style={{color: "var(--text-secondary)"}}>¿En qué te ayudo hoy?</p>
                                    </div>
                                )}

                                <ChatEntries chat={chat} renderChart={(chart) => <AulaChart chart={chart}/>}/>
                            </div>

                            <form onSubmit={onSubmit} className="flex items-end gap-2 border-t p-3" style={{borderColor: "var(--border-soft)"}}>
                                <textarea ref={inputRef} rows={1} maxLength={4000} value={input} onKeyDown={onKeyDown}
                                          onChange={(event) => setInput(event.target.value)} placeholder="Escribe tu pregunta…"
                                          className="textarea textarea-bordered max-h-32 min-h-[40px] flex-1 resize-none text-sm" aria-label="Mensaje"/>
                                <button type="submit" className="btn btn-primary btn-sm h-10 w-10 p-0" disabled={!input.trim() || chat.pending} aria-label="Enviar">
                                    <i className="fa fa-paper-plane"/>
                                </button>
                            </form>
                            <p className="px-4 pb-2 text-xs" style={{color: "var(--text-tertiary)"}}>
                                Aula puede equivocarse: revisa siempre sus respuestas antes de usarlas, porque no siempre son correctas.
                            </p>
                        </>
                    )}
                </section>
            )}

            <button type="button" onClick={() => setOpen((value) => !value)} aria-label={open ? "Cerrar Aula" : "Abrir Aula, el asistente"}
                    className="flex h-14 w-14 items-center justify-center rounded-full border bg-surface text-xl transition-transform hover:scale-105"
                    style={{borderColor: "var(--border-soft)", boxShadow: "0 12px 30px rgba(15, 23, 42, 0.22)", color: "var(--text-primary)"}}>
                {open ? <i className="fa fa-xmark"/> : <AulaLogo size={38}/>}
            </button>
        </div>
    );
};
