import {useState} from "react";
import {useQuery} from "@tanstack/react-query";
import {AssistantService} from "../../../services/assistant/AssistantService.ts";
import {Button} from "../../../components/ui/Button.tsx";
import {Card} from "../../../components/ui/Card.tsx";
import {AulaLogo} from "../AulaLogo.tsx";

type Target = {key: string; name: string; hint: string; href: string; copyFirst?: boolean};

/** Dirección que abre la app de IA con el conector ya escrito; el usuario solo confirma allí. */
const buildTargets = (url: string): Target[] => [
    {
        key: "claude", name: "Claude", hint: "Copia la dirección y abre Claude; allí solo la pegas.", copyFirst: true,
        href: `https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=Aula&connectorUrl=${encodeURIComponent(url)}`,
    },
    {
        key: "cursor", name: "Cursor", hint: "Abre Cursor y agrega el conector.",
        href: `cursor://anysphere.cursor-deeplink/mcp/install?name=aula&config=${btoa(JSON.stringify({url}))}`,
    },
    {
        key: "vscode", name: "VS Code", hint: "Abre VS Code y agrega el servidor MCP.",
        href: `vscode:mcp/install?${encodeURIComponent(JSON.stringify({name: "aula", type: "http", url}))}`,
    },
];

/**
 * Pantalla para conectar Aula a la IA propia de cada persona. Las consultas las procesa esa IA con sus tokens: Aulenyx
 * no responde por su cuenta. Los botones abren la app de IA con el conector listo; si la app no lo admite, se copia la
 * dirección y se agrega a mano.
 */
export const ConnectAulaPage = () => {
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
            // Sin permiso del portapapeles: el texto sigue visible para copiarlo a mano.
        }
    };

    const url = info.data?.url ?? "";
    const local = /\/\/(localhost|127\.0\.0\.1|\[::1\])/.test(url);

    return (
        <div className="mx-auto max-w-3xl space-y-5">
            <Card as="section" elevated className="flex items-center gap-4">
                <AulaLogo size={64}/>
                <div className="min-w-0">
                    <h1 className="text-xl font-semibold text-fg">Conecta Aula a tu IA</h1>
                    <p className="text-sm text-fg-secondary">
                        Aula consulta los datos de tu colegio (cobros, notas, asistencia y cómo usar el sistema) desde la IA que ya usas,
                        con sus tokens y no los de tu colegio. Solo lee, dentro de tus permisos.
                    </p>
                </div>
            </Card>

            {info.isPending && <p className="text-sm text-fg-secondary">Cargando…</p>}
            {info.isError && <p role="alert" className="text-sm text-status-danger">No se pudo cargar el conector.</p>}

            {info.data && !info.data.enabled && (
                <Card as="section" tone="muted" role="alert">
                    <p className="text-sm text-fg-secondary">
                        La IA está apagada en esta organización, así que Aula no puede conectarse. Pídelo a quien administra Aulenyx.
                    </p>
                </Card>
            )}

            {info.data?.enabled && (
                <>
                    <Card as="section" elevated>
                        <Card.Header title="Conexión automática" description="Se abre tu app con el conector listo; solo confirmas allí y luego pulsas Permitir en Aulenyx."/>
                        <div className="grid gap-3 sm:grid-cols-3">
                            {buildTargets(url).map((target) => (
                                <div key={target.key} className="flex flex-col justify-between gap-3 rounded-ds-lg border border-line p-3">
                                    <div>
                                        <strong className="text-fg">{target.name}</strong>
                                        <p className="text-xs text-fg-secondary">{target.hint}</p>
                                    </div>
                                    <Button asChild size="sm">
                                        <a href={target.href} {...(target.copyFirst ? {target: "_blank", rel: "noreferrer", onClick: () => void copy(target.key, url)} : {})}>
                                            Conectar con {target.name}
                                        </a>
                                    </Button>
                                    {copied === target.key && (
                                        <p role="status" className="text-xs text-fg-secondary">
                                            Dirección copiada. En Claude entra a Conectores, pulsa «Agregar conector personalizado» y pega la dirección.
                                        </p>
                                    )}
                                </div>
                            ))}
                        </div>
                    </Card>

                    <Card as="section" elevated>
                        <Card.Header title="Conexión manual" description="Para ChatGPT y cualquier app que admita conectores (MCP) remotos."/>
                        <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-fg-secondary">Dirección del conector</span>
                        <div className="mt-1 flex items-center gap-2">
                            <code className="min-w-0 flex-1 break-all rounded-ds-lg border border-line bg-surface-soft px-3 py-2 text-xs text-fg">{url}</code>
                            <Button size="sm" variant="secondary" leadingIcon={copied === "url" ? "fa-check" : "fa-copy"} onClick={() => copy("url", url)}>
                                {copied === "url" ? "Copiada" : "Copiar"}
                            </Button>
                        </div>
                        {local && (
                            <p className="mt-2 text-xs text-status-danger">
                                Esta dirección es local: solo funciona si tu IA corre en este mismo equipo.
                            </p>
                        )}
                        <ol className="mt-4 list-decimal space-y-1 ps-5 text-sm text-fg-secondary">
                            <li>En tu app de IA agrega un conector personalizado con esa dirección (en ChatGPT, en Ajustes, Conectores, con el modo desarrollador activo).</li>
                            <li>Se abrirá Aulenyx: revisa quién pide el acceso y pulsa <strong>Permitir</strong>.</li>
                            <li>Pregunta lo que quieras: cobros, notas, asistencia o cómo usar el sistema.</li>
                        </ol>
                        <div className="mt-4 flex flex-wrap items-center gap-2">
                            <code className="min-w-0 flex-1 break-all rounded-ds-lg border border-line bg-surface-soft px-3 py-2 text-xs text-fg">{`claude mcp add --transport http aula ${url}`}</code>
                            <Button size="sm" variant="secondary" leadingIcon={copied === "cli" ? "fa-check" : "fa-copy"}
                                    onClick={() => copy("cli", `claude mcp add --transport http aula ${url}`)}>
                                {copied === "cli" ? "Copiado" : "Copiar comando de Claude Code"}
                            </Button>
                        </div>
                        <p className="mt-4 text-xs text-fg-secondary">
                            No hay llaves ni contraseñas que copiar. Para desconectarla, quita el conector en tu app de IA.
                        </p>
                    </Card>
                </>
            )}
        </div>
    );
};
