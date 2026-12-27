import type {ToastOptions} from "react-toastify";

/** Aviso de error desde el código de arranque: la librería de avisos se descarga aparte y no retrasa la primera pantalla. */
export const notifyError = (message: string, options?: ToastOptions): void => {
    void import("react-toastify")
        .then(({toast}) => toast.error(message, options))
        .catch(() => console.error(message));
};
