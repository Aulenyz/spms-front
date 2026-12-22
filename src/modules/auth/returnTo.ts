/** Página a la que volver después de iniciar sesión: solo donde una app de IA pide permiso. */
export const RETURN_KEY = "auth_return_to";
const PREFIX = "/oauth/authorize";

export const rememberReturnTo = (path: string): void => {
    if (path.startsWith(PREFIX)) sessionStorage.setItem(RETURN_KEY, path);
};

/** La ruta recordada, que se olvida al leerla. */
export const takeReturnTo = (): string | undefined => {
    const path = sessionStorage.getItem(RETURN_KEY);
    sessionStorage.removeItem(RETURN_KEY);
    return path?.startsWith(PREFIX) ? path : undefined;
};
