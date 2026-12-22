import {useState} from "react";
import {useQuery} from "@tanstack/react-query";
import {AssistantService} from "../../../services/assistant/AssistantService.ts";
import {Button} from "../../../components/ui/Button.tsx";

type Target = {key: string; name: string; href: string; copyFirst?: boolean};

/** Enlaces que abren la app de IA con el conector ya escrito; la persona solo confirma allí. */
const buildTargets = (url: string): Target[] => [
    {
        key: "claude", name: "Claude", copyFirst: true,
        href: `https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=Aula&connectorUrl=${encodeURIComponent(url)}`,
    },
    {key: "cursor", name: "Cursor", href: `cursor://anysphere.cursor-deeplink/mcp/install?name=aula&config=${btoa(JSON.stringify({url}))}`},
    {key: "vscode", name: "VS Code", href: `vscode:mcp/install?${encodeURIComponent(JSON.stringify({name: "aula", type: "http", url}))}`},
];

/**
 * Conectar Aula a la IA propia de la persona: las consultas las procesa esa IA con sus tokens, Aulenyx no responde por su
 * cuenta. Los botones abren la app con el conector listo; si no lo admite, se copia la dirección y se pega allí.
 */
export const ConnectAulaPanel = () => {
    const info = useQuery({
        queryKey: ["assistant", "connector"],
        queryFn: () => AssistantService.instance.connector(),
        meta: {silent: true},
    });
    const [copied, setCopied] = useState<string>();

    const copy = async (key: string, text: string) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(key);
            window.setTimeout(() => setCopied(undefined), 8000);
        } catch {
            // Sin permiso del portapapeles: la dirección sigue visible para copiarla a mano.
        }
    };

    if (info.isPending) return <p className="text-sm text-fg-secondary">Cargando…</p>;
    if (info.isError || !info.data) return <p role="alert" className="text-sm text-status-danger">No se pudo cargar el conector.</p>;
    if (!info.data.enabled) {
        return <p role="alert" className="text-sm text-fg-secondary">La IA está apagada en esta organización, así que Aula no puede conectarse. Pídelo a quien administra Aulenyx.</p>;
    }

    const url = info.data.url;
    const local = /\/\/(localhost|127\.0\.0\.1|\[::1\])/.test(url);
    return (
        <div className="space-y-3 text-sm">
            <p className="text-fg-secondary">
                Usa Aula desde tu propia IA, con sus tokens y no los de tu colegio. Pulsa tu app y luego <strong>Permitir</strong> aquí; solo lee, dentro de tus permisos.
            </p>
            <div className="grid gap-2">
                {buildTargets(url).map((target) => (
                    <Button key={target.key} asChild size="sm">
                        <a href={target.href} {...(target.copyFirst ? {target: "_blank", rel: "noreferrer", onClick: () => void copy(target.key, url)} : {})}>
                            Conectar con {target.name}
                        </a>
                    </Button>
                ))}
            </div>
            {copied === "claude" && (
                <p role="status" className="text-xs text-fg-secondary">
                    Dirección copiada. En Claude, en Conectores, pulsa «Agregar conector personalizado» y pégala.
                </p>
            )}
            <div>
                <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-fg-secondary">ChatGPT u otra app</span>
                <div className="mt-1 flex items-center gap-2">
                    <code className="min-w-0 flex-1 break-all rounded-ds-lg border border-line bg-surface-soft px-2.5 py-1.5 text-xs text-fg">{url}</code>
                    <Button size="sm" variant="secondary" leadingIcon={copied === "url" ? "fa-check" : "fa-copy"} onClick={() => copy("url", url)}>
                        {copied === "url" ? "Copiada" : "Copiar"}
                    </Button>
                </div>
                <p className="mt-1 text-xs text-fg-secondary">Agrégala como conector personalizado (MCP) en tu app. Sin llaves ni contraseñas.</p>
                {local && <p className="mt-1 text-xs text-status-danger">Esta dirección es local: solo funciona si tu IA corre en este mismo equipo.</p>}
            </div>
        </div>
    );
};
