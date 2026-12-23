import {ReactNode, useState} from "react";
import {useQuery} from "@tanstack/react-query";
import {AssistantService} from "../../../services/assistant/AssistantService.ts";
import {Button} from "../../../components/ui/Button.tsx";
import {Card} from "../../../components/ui/Card.tsx";
import {AulaLogo} from "../AulaLogo.tsx";

type CopyField = {key: string; label: string; text: string};

/**
 * Instructivo para conectar Aula a la IA propia de cada persona (conector MCP). Es aparte del chat de Aula: aquí las
 * consultas las procesa la IA de la persona con sus propios tokens y no cuentan contra el cupo de la organización.
 */
export const ConnectAiPage = () => {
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
            window.setTimeout(() => setCopied(undefined), 6000);
        } catch {
            // Sin permiso del portapapeles: el texto sigue visible para copiarlo a mano.
        }
    };

    const url = info.data?.url ?? "";
    const local = /\/\/(localhost|127\.0\.0\.1|\[::1\])/.test(url);

    const copyBox = ({key, label, text}: CopyField): ReactNode => (
        <div key={key} className="mt-2 flex items-center gap-2">
            <code className="min-w-0 flex-1 break-all rounded-ds-lg border border-line bg-surface-soft px-3 py-2 text-xs text-fg">{text}</code>
            <Button size="sm" variant="secondary" leadingIcon={copied === key ? "fa-check" : "fa-copy"} onClick={() => copy(key, text)}>
                {copied === key ? "Copiado" : label}
            </Button>
        </div>
    );

    const apps: {name: string; icon: string; open?: {label: string; href: string}; steps: ReactNode[]; command?: CopyField}[] = [
        {
            name: "Claude", icon: "fa-comment-dots",
            open: {label: "Abrir Claude", href: "https://claude.ai/customize/connectors"},
            steps: [
                "Copia la dirección del conector.",
                <>En Claude entra a <strong>Conectores</strong> y pulsa <strong>Agregar conector personalizado</strong>.</>,
                "Escribe «Aula» como nombre, pega la dirección y guarda.",
                <>Claude abre Aulenyx: revisa quién pide el acceso y pulsa <strong>Permitir</strong>.</>,
            ],
        },
        {
            name: "ChatGPT", icon: "fa-robot",
            open: {label: "Abrir ChatGPT", href: "https://chatgpt.com/#settings/Connectors"},
            steps: [
                "Copia la dirección del conector.",
                <>En ChatGPT entra a <strong>Ajustes</strong> y <strong>Aplicaciones</strong> (o Conectores); si lo pide, activa el modo desarrollador.</>,
                <>Pulsa <strong>Crear</strong> una app MCP, escribe «Aula» y pega la dirección.</>,
                <>Se abre Aulenyx: pulsa <strong>Permitir</strong>. Después, en un chat, pide usar el complemento AULA.</>,
            ],
        },
        {
            name: "Claude Code", icon: "fa-terminal",
            steps: [
                "Copia el comando y pégalo en tu terminal.",
                <>Abre Claude Code, escribe <code>/mcp</code>, elige <strong>aula</strong> y pulsa <strong>Authenticate</strong>.</>,
                <>En el navegador se abre Aulenyx: pulsa <strong>Permitir</strong>.</>,
            ],
            command: {key: "claudecode", label: "Copiar comando", text: `claude mcp add --transport http aula ${url}`},
        },
        {
            name: "Gemini CLI", icon: "fa-terminal",
            steps: [
                "Copia el comando y pégalo en tu terminal. La app de Gemini no permite conectores propios; se usa Gemini CLI.",
                <>Abre Gemini CLI y escribe <code>/mcp auth aula</code>.</>,
                <>En el navegador se abre Aulenyx: pulsa <strong>Permitir</strong>.</>,
            ],
            command: {key: "gemini", label: "Copiar comando", text: `gemini mcp add --scope user --transport http aula ${url}`},
        },
    ];

    return (
        <div className="mx-auto max-w-3xl space-y-5">
            <Card as="section" elevated className="flex items-center gap-4">
                <AulaLogo size={64}/>
                <div className="min-w-0">
                    <h1 className="text-xl font-semibold text-fg">Conectar Aula a mi IA</h1>
                    <p className="text-sm text-fg-secondary">
                        Además del chat de Aulenyx, puedes usar Aula desde la IA que ya tienes (Claude, ChatGPT y otras). Ella procesa tus consultas
                        con sus propios tokens, no con el cupo de tu colegio. Solo consulta, dentro de tus permisos, y no usa llaves ni contraseñas.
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
                        <Card.Header title="Dirección del conector" description="Es la misma para todas las apps. No contiene llaves ni contraseñas."/>
                        {copyBox({key: "url", label: "Copiar", text: url})}
                        {local && <p className="mt-2 text-xs text-status-danger">Esta dirección es local: solo funciona si tu IA corre en este mismo equipo.</p>}
                    </Card>

                    {apps.map((app) => (
                        <Card as="section" elevated key={app.name}>
                            <Card.Header title={app.name} description={app.name === "Claude Code" || app.name === "Gemini CLI" ? "Desde la terminal" : "Desde la app o la web"}/>
                            <ol className="list-decimal space-y-1 ps-5 text-sm text-fg-secondary">
                                {app.steps.map((step, index) => <li key={index}>{step}</li>)}
                            </ol>
                            {app.command && copyBox(app.command)}
                            {app.open && (
                                <div className="mt-3">
                                    <Button asChild size="sm" variant="secondary">
                                        <a href={app.open.href} target="_blank" rel="noreferrer" onClick={() => void copy("url", url)}>{app.open.label}</a>
                                    </Button>
                                    <span className="ms-2 text-xs text-fg-secondary">También copia la dirección.</span>
                                </div>
                            )}
                        </Card>
                    ))}

                    <p className="text-xs text-fg-secondary">
                        Para desconectar Aula, quita el conector en tu app de IA. Si pierdes el permiso de usar el asistente o sales de la organización, la conexión deja de funcionar.
                    </p>
                </>
            )}
        </div>
    );
};
