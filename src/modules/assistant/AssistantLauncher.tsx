import {Link, useLocation} from "react-router-dom";
import {AulaLogo} from "./AulaLogo.tsx";

export const ASSISTANT_CONNECT_PATH = "/assistant/connect";

/** Botón flotante de Aula: lleva a la pantalla para conectarla a la IA propia de cada persona. */
export const AssistantLauncher = () => {
    const {pathname} = useLocation();
    if (pathname.startsWith(ASSISTANT_CONNECT_PATH)) return null;
    return (
        <Link to={ASSISTANT_CONNECT_PATH} aria-label="Conectar Aula a mi IA" title="Conectar Aula a mi IA"
              className="no-print fixed bottom-5 right-5 z-[9000] flex h-14 w-14 items-center justify-center rounded-full border bg-surface shadow-ds-card transition hover:scale-105"
              style={{borderColor: "var(--border-soft)", boxShadow: "0 12px 30px rgba(15, 23, 42, 0.22)"}}>
            <AulaLogo size={38}/>
        </Link>
    );
};
