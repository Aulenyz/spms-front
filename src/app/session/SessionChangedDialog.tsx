import {Dialog} from "../../components/overlay/Dialog.tsx";
import {Button} from "../../components/ui/Button.tsx";
import {readCompanyId, SessionChange} from "../../services/BaseService.ts";

type Notice = { title: string, description: string, action: string, hideScreen?: boolean };

const NOTICES: Record<SessionChange, Notice> = {
    company: {
        title: "Cambiaste de colegio en otra pestaña",
        description: "Esta pestaña sigue en el colegio anterior y ya no puede guardar. Para no perder lo que tengas sin guardar, vuelve a ese colegio en la otra pestaña.",
        action: "Actualizar",
    },
    "signed-out": {
        title: "Se cerró la sesión en otra pestaña",
        description: "Para no perder lo que tengas sin guardar, inicia sesión en otra pestaña con el mismo usuario y colegio.",
        action: "Iniciar sesión",
        hideScreen: true,
    },
    user: {
        title: "Entró otro usuario en otra pestaña",
        description: "Esta pestaña ya no puede guardar con el usuario anterior.",
        action: "Actualizar",
        hideScreen: true,
    },
};

/** Recarga completa: descarta la caché y el estado de la sesión anterior. */
const restart = (change: SessionChange) => {
    const path = change === "signed-out" ? "/auth/login" : readCompanyId() ? "/home" : "/auth/select-organization";
    window.location.assign(path);
};

export const SessionChangedDialog = ({change}: { change: SessionChange }) => {
    const {title, description, action, hideScreen} = NOTICES[change];
    return (
        <Dialog open onOpenChange={() => undefined} dismissible={false} size="sm" title={title} description={description}
                overlayClassName={hideScreen ? "!bg-surface" : undefined}
                footer={<Button variant="primary" onClick={() => restart(change)}>{action}</Button>}>
            <p className="text-sm text-fg-secondary">Al continuar se descarta lo que no hayas guardado en esta pestaña.</p>
        </Dialog>
    );
};
