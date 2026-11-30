import {useRef} from "react";

/**
 * Devuelve el foco al elemento que abrió el diálogo al cerrarlo. Los diálogos son controlados y no usan
 * `Dialog.Trigger`, así que Radix no conoce el disparador: se recuerda el elemento enfocado al abrir.
 */
export const useRestoreFocus = (open: boolean) => {
    const opener = useRef<HTMLElement | null>(null);
    const wasOpen = useRef(false);
    if (open && !wasOpen.current && document.activeElement instanceof HTMLElement && document.activeElement !== document.body) {
        opener.current = document.activeElement;
    }
    wasOpen.current = open;

    return (event: Event) => {
        const target = opener.current;
        opener.current = null;
        if (target?.isConnected) {
            event.preventDefault();
            target.focus();
        }
    };
};
