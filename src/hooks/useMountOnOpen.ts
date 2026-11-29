import {useState} from "react";

/** Devuelve true desde la primera vez que `open` es true y se mantiene así. Permite montar (y descargar) un modal perezoso solo al abrirlo la primera vez. */
export const useMountOnOpen = (open: boolean): boolean => {
    const [mounted, setMounted] = useState(open);
    if (open && !mounted) setMounted(true);
    return mounted || open;
};
