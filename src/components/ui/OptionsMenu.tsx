import {useEffect, useRef, useState} from "react";
import {createPortal} from "react-dom";

export type OptionsMenuItem = {
    label: string;
    icon: string;
    onSelect: () => void | Promise<unknown>;
    /** Se muestra solo si es verdadero (por ejemplo, según el permiso). */
    visible?: boolean;
    /** Acción que quita acceso o desactiva: se muestra en rojo. */
    danger?: boolean;
};

const PANEL_WIDTH = 256;
const ITEM_HEIGHT = 40;

/**
 * Engranaje que abre un panel con las acciones de un registro. El panel flota sobre la página para que no lo
 * recorten las tablas ni las tarjetas. Mientras una acción asíncrona corre, su ícono gira.
 */
export const OptionsMenu = ({items, label = "Opciones"}: { items: OptionsMenuItem[]; label?: string }) => {
    const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
    const [running, setRunning] = useState<string | null>(null);
    const trigger = useRef<HTMLButtonElement | null>(null);
    const panel = useRef<HTMLDivElement | null>(null);
    const shown = items.filter((item) => item.visible !== false);
    const open = position !== null;

    useEffect(() => {
        if (!open) return;
        const close = () => setPosition(null);
        const handlePointer = (event: MouseEvent) => {
            const target = event.target as Node;
            if (!trigger.current?.contains(target) && !panel.current?.contains(target)) close();
        };
        const handleKey = (event: KeyboardEvent) => {
            if (event.key !== "Escape") return;
            close();
            trigger.current?.focus();
        };
        const handleScroll = (event: Event) => {
            if (!panel.current?.contains(event.target as Node)) close();
        };
        panel.current?.querySelector("button")?.focus({preventScroll: true});
        document.addEventListener("mousedown", handlePointer);
        document.addEventListener("keydown", handleKey);
        window.addEventListener("scroll", handleScroll, true);
        window.addEventListener("resize", close);
        return () => {
            document.removeEventListener("mousedown", handlePointer);
            document.removeEventListener("keydown", handleKey);
            window.removeEventListener("scroll", handleScroll, true);
            window.removeEventListener("resize", close);
        };
    }, [open]);

    if (shown.length === 0) return null;

    const toggle = () => {
        const rect = trigger.current?.getBoundingClientRect();
        if (open || !rect) return setPosition(null);
        const height = shown.length * ITEM_HEIGHT + 60;
        const below = rect.bottom + 8;
        setPosition({
            top: below + height > window.innerHeight ? Math.max(8, rect.top - height - 8) : below,
            left: Math.max(8, Math.min(rect.right - PANEL_WIDTH, window.innerWidth - PANEL_WIDTH - 8)),
        });
    };

    const select = async (item: OptionsMenuItem) => {
        setRunning(item.label);
        // Si la acción abre un diálogo, al cerrarlo el foco vuelve al engranaje.
        trigger.current?.focus({preventScroll: true});
        try {
            await item.onSelect();
        } finally {
            setRunning(null);
            setPosition(null);
        }
    };

    return (
        <div className="inline-flex flex-shrink-0">
            <button ref={trigger} type="button" className="icon-button h-9 w-9" title={label} aria-label={label} aria-expanded={open}
                    onClick={toggle}>
                <i className="fa fa-gear text-sm"/>
            </button>
            {position && createPortal(
                <div ref={panel} className="floating-panel fixed z-[10000]" style={{top: position.top, left: position.left, width: PANEL_WIDTH}}>
                    <div className="floating-panel-header">Opciones</div>
                    <div className="space-y-1 p-2">
                        {shown.map((item) => (
                            <button key={item.label} type="button" className={`profile-menu-item w-full ${item.danger ? "text-[var(--danger)]" : ""}`} disabled={running !== null}
                                    onClick={() => void select(item)}>
                                <i className={`fa ${running === item.label ? "fa-spinner fa-spin" : item.icon} ${item.danger ? "" : "text-[var(--accent)]"}`}/>
                                <span>{item.label}</span>
                            </button>
                        ))}
                    </div>
                </div>,
                document.body,
            )}
        </div>
    );
};
