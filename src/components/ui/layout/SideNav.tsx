import {KeyboardEvent} from "react";
import {cn} from "../../../lib/cn.ts";
import {Badge} from "../Badge.tsx";
import {Icon} from "../Icon.tsx";

export type SideNavItem = {
    key: string;
    label: string;
    /** Clase Font Awesome (por ejemplo "fa-calculator"). */
    icon?: string;
    /** Aviso corto a la derecha (por ejemplo "Revisar"). */
    flag?: string;
};

type SideNavProps = {
    items: SideNavItem[];
    active: string;
    onSelect: (key: string) => void;
    /** Nombre accesible del menú. */
    label: string;
    /** Prefijo de los ids: cada opción es `${idPrefix}-tab-${key}` y controla `${idPrefix}-panel-${key}`. */
    idPrefix: string;
    className?: string;
};

/**
 * Submenú de una pantalla de configuración: columna a la izquierda en pantallas anchas y fila con
 * desplazamiento en las estrechas. Pensado para mostrar un panel a la vez en lugar de una página larga.
 */
export const SideNav = ({items, active, onSelect, label, idPrefix, className}: SideNavProps) => {
    const move = (event: KeyboardEvent<HTMLDivElement>) => {
        const keys = ["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft", "Home", "End"];
        if (!keys.includes(event.key)) return;
        event.preventDefault();
        const index = items.findIndex((item) => item.key === active);
        const next = event.key === "Home" ? 0
            : event.key === "End" ? items.length - 1
                : (index + (event.key === "ArrowDown" || event.key === "ArrowRight" ? 1 : -1) + items.length) % items.length;
        onSelect(items[next].key);
        document.getElementById(`${idPrefix}-tab-${items[next].key}`)?.focus();
    };

    return (
        <div role="tablist" aria-orientation="vertical" aria-label={label} onKeyDown={move}
             className={cn("flex gap-1 overflow-x-auto pb-1 lg:w-56 lg:shrink-0 lg:flex-col lg:overflow-visible lg:pb-0", className)}>
            {items.map((item) => {
                const selected = item.key === active;
                return (
                    <button key={item.key} type="button" role="tab" id={`${idPrefix}-tab-${item.key}`} aria-selected={selected}
                            aria-controls={`${idPrefix}-panel-${item.key}`} tabIndex={selected ? 0 : -1} onClick={() => onSelect(item.key)}
                            className={cn(
                                "flex items-center gap-2.5 whitespace-nowrap rounded-ds-md px-3 py-2 text-left text-sm font-semibold transition-colors duration-fast",
                                selected ? "bg-accent-soft text-accent-deep" : "text-fg-secondary hover:bg-surface-soft hover:text-fg",
                            )}>
                        {item.icon && <Icon name={item.icon} className="w-4 text-center"/>}
                        <span className="flex-1">{item.label}</span>
                        {item.flag && <Badge tone="danger">{item.flag}</Badge>}
                    </button>
                );
            })}
        </div>
    );
};
