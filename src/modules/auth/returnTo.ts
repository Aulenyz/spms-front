const RETURN_KEY = "auth_return_to";

/** Solo se vuelve a la página donde una app de IA pide permiso; cualquier otra ruta se ignora. */
const isReturnable = (path: string | null | undefined): path is string =>
    typeof path === "string" && path.startsWith("/oauth/authorize");

/** Recuerda a dónde volver después de iniciar sesión (y elegir organización). */
export const rememberReturnTo = (path: string): void => {
    if (isReturnable(path)) sessionStorage.setItem(RETURN_KEY, path);
};

/** La ruta recordada, que se olvida al leerla. */
export const takeReturnTo = (): string | undefined => {
    const path = sessionStorage.getItem(RETURN_KEY);
    sessionStorage.removeItem(RETURN_KEY);
    return isReturnable(path) ? path : undefined;
};
