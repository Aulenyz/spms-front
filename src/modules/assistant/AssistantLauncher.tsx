import {useEffect, useState} from "react";
import {AulaLogo} from "./AulaLogo.tsx";
import {ConnectAulaPanel} from "./connector/ConnectAulaPanel.tsx";

/** Botón flotante de Aula: abre un panel pequeño para conectarla a la IA propia de cada persona, sin salir de la pantalla. */
export const AssistantLauncher = () => {
    const [open, setOpen] = useState(false);

    useEffect(() => {
        if (!open) return;
        const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [open]);

    return (
        <div className="no-print fixed bottom-5 right-5 z-[9000] flex flex-col items-end gap-3">
            {open && (
                <section role="dialog" aria-label="Conectar Aula a mi IA"
                         className="w-[min(360px,calc(100vw-32px))] rounded-[22px] border bg-surface"
                         style={{borderColor: "var(--border-soft)", boxShadow: "0 24px 60px rgba(15, 23, 42, 0.22)"}}>
                    <header className="flex items-center gap-3 border-b px-4 py-3" style={{borderColor: "var(--border-soft)"}}>
                        <AulaLogo size={36}/>
                        <div className="min-w-0 flex-1">
                            <strong className="block text-sm text-fg">Aula</strong>
                            <span className="text-xs text-fg-secondary">Tu asistente de Aulenyx, en tu propia IA</span>
                        </div>
                        <button type="button" className="row-action" title="Cerrar" aria-label="Cerrar" onClick={() => setOpen(false)}>
                            <i className="fa fa-xmark"/>
                        </button>
                    </header>
                    <div className="max-h-[min(70vh,460px)] overflow-y-auto px-4 py-4">
                        <ConnectAulaPanel/>
                    </div>
                </section>
            )}
            <button type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open}
                    aria-label={open ? "Cerrar Aula" : "Conectar Aula a mi IA"} title="Conectar Aula a mi IA"
                    className="flex h-14 w-14 items-center justify-center rounded-full border bg-surface transition hover:scale-105"
                    style={{borderColor: "var(--border-soft)", boxShadow: "0 12px 30px rgba(15, 23, 42, 0.22)"}}>
                <AulaLogo size={38}/>
            </button>
        </div>
    );
};
