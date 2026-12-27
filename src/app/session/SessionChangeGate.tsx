import {lazy, Suspense, useEffect, useState} from "react";
import {sessionChange} from "../../services/BaseService.ts";

const SessionChangedDialog = lazy(() => import("./SessionChangedDialog.tsx")
    .then((module) => ({default: module.SessionChangedDialog}))
    .catch(() => ({default: () => <p role="alert" className="fixed inset-x-0 top-0 z-toast bg-surface p-3 text-center text-status-danger">La sesión cambió en otra pestaña. Recarga la página.</p>})));

/**
 * Bloquea la pestaña cuando en otra se cambia de colegio, se cierra la sesión o entra otro usuario. No recarga sola
 * para no perder sin avisar lo que se esté escribiendo, y se quita si la otra pestaña vuelve a la sesión anterior.
 */
export const SessionChangeGate = () => {
    const [change, setChange] = useState(sessionChange);

    useEffect(() => {
        const check = () => setChange(sessionChange());
        window.addEventListener("storage", check);
        // Una página restaurada con «atrás» no recibió los eventos ocurridos mientras estaba guardada.
        window.addEventListener("pageshow", check);
        return () => {
            window.removeEventListener("storage", check);
            window.removeEventListener("pageshow", check);
        };
    }, []);

    if (!change) return null;
    return (
        <Suspense fallback={null}>
            <SessionChangedDialog change={change}/>
        </Suspense>
    );
};
