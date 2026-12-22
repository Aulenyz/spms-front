import {useState} from "react";
import {useQuery} from "@tanstack/react-query";
import {AssistantService} from "../../../services/assistant/AssistantService.ts";
import {Button} from "../../../components/ui/Button.tsx";

/** Cómo conectar Aula a la IA propia de la persona: la dirección del conector y los pasos. */
export const ConnectAiPanel = () => {
    const info = useQuery({
        queryKey: ["assistant", "connector"],
        queryFn: () => AssistantService.instance.connector(),
        meta: {silent: true},
    });
    const [copied, setCopied] = useState(false);

    const copy = async () => {
        if (!info.data) return;
        try {
            await navigator.clipboard.writeText(info.data.url);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2000);
        } catch {
            // Sin permiso del portapapeles: la dirección sigue visible para copiarla a mano.
        }
    };

    return (
        <div className="space-y-3">
            <p style={{color: "var(--text-secondary)"}}>
                Conecta Aula a tu propia IA (Claude, ChatGPT u otra que admita conectores) y consulta desde allí con sus
                tokens, no los de tu colegio. Solo lee datos de tu organización, dentro de tus permisos.
            </p>
            {info.isPending && <p style={{color: "var(--text-tertiary)"}}>Cargando…</p>}
            {info.isError && <p style={{color: "var(--danger)"}}>No se pudo cargar el conector.</p>}
            {info.data && (
                <>
                    <div>
                        <span className="text-[11px] font-bold uppercase tracking-[0.08em]" style={{color: "var(--text-tertiary)"}}>
                            Dirección del conector
                        </span>
                        <div className="mt-1 flex items-center gap-2">
                            <code className="min-w-0 flex-1 break-all rounded-xl border px-3 py-2 text-xs"
                                  style={{borderColor: "var(--border-soft)", background: "var(--surface-muted)", color: "var(--text-primary)"}}>
                                {info.data.url}
                            </code>
                            <Button size="sm" variant="secondary" leadingIcon={copied ? "fa-check" : "fa-copy"} onClick={copy}>
                                {copied ? "Copiada" : "Copiar"}
                            </Button>
                        </div>
                    </div>
                    <ol className="list-decimal space-y-1 ps-5" style={{color: "var(--text-secondary)"}}>
                        <li>En tu app de IA agrega un conector personalizado con esa dirección.</li>
                        <li>Se abrirá Aulenyx: revisa quién pide el acceso y pulsa <strong>Permitir</strong>.</li>
                        <li>Pregunta lo que quieras: cobros, notas, asistencia o cómo usar el sistema.</li>
                    </ol>
                    <p className="text-xs" style={{color: "var(--text-tertiary)"}}>
                        No hay llaves ni contraseñas que copiar. Para desconectarla, quita el conector en tu app de IA.
                    </p>
                </>
            )}
        </div>
    );
};
