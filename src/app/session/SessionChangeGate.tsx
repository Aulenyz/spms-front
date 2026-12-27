import {useEffect, useState} from "react";
import {sessionChange} from "../../services/BaseService.ts";
import type {SessionChangedDialog} from "./SessionChangedDialog.tsx";

/**
 * Bloquea la pestaña cuando en otra se cambia de colegio, se cierra la sesión o entra otro usuario. No recarga sola
 * para no perder sin avisar lo que se esté escribiendo, y se quita si la otra pestaña vuelve a la sesión anterior.
 */
export const SessionChangeGate = () => {
    const [change, setChange] = useState(sessionChange);
    const [Dialog, setDialog] = useState<typeof SessionChangedDialog>();

    useEffect(() => {
        // El aviso se descarga al abrir la página: pedirlo cuando cambia la sesión, sin red o tras publicar una
        // versión, la recargaría y se perdería lo escrito
        import("./SessionChangedDialog.tsx")
            .then((module) => setDialog(() => module.SessionChangedDialog))
            .catch(() => undefined);
        const check = () => setChange(sessionChange());
        window.addEventListener("storage", check);
        // Una página restaurada con «atrás» no recibió los eventos ocurridos mientras estaba guardada.
        window.addEventListener("pageshow", check);
        return () => {
            window.removeEventListener("storage", check);
            window.removeEventListener("pageshow", check);
        };
    }, []);

    return change && Dialog ? <Dialog change={change}/> : null;
};
