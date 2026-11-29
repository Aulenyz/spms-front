/**
 * Elementos fuera del contenido del diálogo con los que se puede interactuar sin cerrarlo
 * (listas desplegables con portal y notificaciones).
 */
const OVERLAY_SAFE_SELECTOR = ".search-select-dropdown, .Toastify";

/** Evita que un clic en una lista desplegable o en un toast (fuera del contenido) cierre el diálogo. */
export const keepOpenOnSafeTargets = (event: Event) => {
    const target = (event as CustomEvent<{originalEvent?: Event}>).detail?.originalEvent?.target ?? event.target;
    if (target instanceof Element && target.closest(OVERLAY_SAFE_SELECTOR)) event.preventDefault();
};
