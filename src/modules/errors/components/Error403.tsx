import {useLocation} from "react-router-dom";
import {useAuthContext} from "../../../contexts/AuthContext.tsx";
import {ErrorScreen} from "./ErrorScreen.tsx";

export const Error403 = () => {
    const {logout} = useAuthContext();
    const withoutPages = Boolean((useLocation().state as {withoutPages?: boolean} | null)?.withoutPages);

    return (
        <ErrorScreen
            code="403"
            title="Acceso restringido"
            icon="fa-shield-halved"
            message={withoutPages ? "Tu rol no tiene pantallas en la web." : "Tu usuario no tiene permisos para entrar en esta sección."}
            hint={withoutPages
                ? "Si eres docente, entra con la aplicación móvil. Si necesitas trabajar aquí, pide acceso al administrador."
                : "Pide al administrador que revise los permisos de tu rol, o comprueba el colegio seleccionado."}
            actions={[
                {label: "Cambiar de colegio", to: "/auth/select-organization"},
                {label: "Cerrar sesión", onClick: () => logout?.(), variant: "light"},
            ]}
        />
    );
};
