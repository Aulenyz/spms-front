const RELOAD_KEY = "chunk-reload-at";
/** Mínimo entre dos recargas automáticas: evita un bucle si el fallo no se debe a una versión nueva (sin conexión, por ejemplo). */
const RELOAD_WINDOW_MS = 30_000;

export const isChunkLoadError = (error: unknown): boolean => {
    const message = String((error as { message?: string })?.message ?? error ?? "");
    return /dynamically imported module|Importing a module script failed|Failed to fetch dynamically|error loading dynamically|Unable to preload CSS|Expected a JavaScript.*module script|MIME type/i.test(message);
};

/**
 * Recarga la página una sola vez para traer la versión nueva de la aplicación. Devuelve `false` si ya se recargó
 * hace poco (en ese caso quien llama debe mostrar el error en vez de recargar otra vez).
 */
export const reloadForNewVersion = (): boolean => {
    try {
        const last = Number(sessionStorage.getItem(RELOAD_KEY) ?? 0);
        if (Date.now() - last < RELOAD_WINDOW_MS) return false;
        sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
    } catch {
        return false;
    }
    window.location.reload();
    return true;
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Carga un módulo dinámico con recuperación: reintenta una vez (fallo de red pasajero) y, si sigue fallando,
 * recarga la página porque lo más probable es que se haya publicado una versión nueva y el archivo con hash ya no exista.
 */
export const loadWithRecovery = async <T>(loader: () => Promise<T>): Promise<T> => {
    try {
        return await loader();
    } catch (first) {
        if (!isChunkLoadError(first)) throw first;
        await sleep(400);
        try {
            return await loader();
        } catch (second) {
            if (isChunkLoadError(second) && reloadForNewVersion()) return new Promise<T>(() => undefined);
            throw second;
        }
    }
};

/** Vite avisa con este evento cuando falla la precarga de un chunk o de su CSS: se recarga una vez en vez de dejar la pantalla rota. */
export const installChunkRecovery = () => {
    window.addEventListener("vite:preloadError", (event) => {
        if (reloadForNewVersion()) event.preventDefault();
    });
};
