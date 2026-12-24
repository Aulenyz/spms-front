import {ReactNode, useState} from "react";
import {useQuery} from "@tanstack/react-query";
import {AssistantService} from "../../../services/assistant/AssistantService.ts";
import {Button} from "../../../components/ui/Button.tsx";
import {Icon} from "../../../components/ui/Icon.tsx";
import {cn} from "../../../lib/cn.ts";
import {ChatGptLogo, ClaudeLogo, GeminiLogo} from "./AiLogos.tsx";

type AppOption = {key: string; label: string; icon: ReactNode; steps: ReactNode[]; open?: {label: string; href: string}; command?: string};

const strong = (text: string) => <strong className="font-semibold text-fg">{text}</strong>;

const appsFor = (url: string): AppOption[] => [
    {
        key: "claude", label: "Claude", icon: <ClaudeLogo/>,
        steps: [<>{strong("Conectores")} › {strong("Agregar conector personalizado")}</>, <>Pega la dirección y pulsa {strong("Permitir")}</>],
        open: {label: "Abrir Claude", href: "https://claude.ai/customize/connectors"},
    },
    {
        key: "chatgpt", label: "ChatGPT", icon: <ChatGptLogo/>,
        steps: [<>{strong("Ajustes")} › {strong("Aplicaciones")} › Crear app MCP</>, <>Pega la dirección y pulsa {strong("Permitir")}</>],
        open: {label: "Abrir ChatGPT", href: "https://chatgpt.com/#settings/Connectors"},
    },
    {
        key: "gemini", label: "Gemini", icon: <GeminiLogo/>,
        steps: ["Pega este comando en la terminal (Gemini CLI)", <>Escribe <code>/mcp auth aula</code> y pulsa {strong("Permitir")}</>],
        command: `gemini mcp add --scope user --transport http aula ${url}`,
    },
    {
        key: "terminal", label: "Terminal", icon: <Icon name="fa-terminal"/>,
        steps: ["Pega este comando en la terminal (Claude Code)", <>Escribe <code>/mcp</code>, elige aula y pulsa {strong("Permitir")}</>],
        command: `claude mcp add --transport http aula ${url}`,
    },
    {
        key: "other", label: "Otra", icon: <Icon name="fa-ellipsis"/>,
        steps: ["Agrega un servidor MCP de tipo HTTP en tu IA", <>Pega la dirección y pulsa {strong("Permitir")}</>],
    },
];

/**
 * Conecta Aula a la IA propia de cada persona (conector MCP): la dirección, la app elegida y dos pasos cortos. Es
 * aparte del chat de Aula: las consultas las procesa la IA de la persona con sus propios tokens.
 */
export const ConnectAiPanel = () => {
    const info = useQuery({
        queryKey: ["assistant", "connector"],
        queryFn: () => AssistantService.instance.connector(),
        meta: {silent: true},
    });
    const [selected, setSelected] = useState("claude");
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
    const apps = appsFor(url);
    const app = apps.find((item) => item.key === selected) ?? apps[0];

    const copyBox = (key: string, text: string) => (
        <div className="flex items-center gap-2">
            <code className="min-w-0 flex-1 break-all rounded-ds-md border border-line bg-surface-soft px-3 py-2 text-xs text-fg">{text}</code>
            <Button size="sm" variant="secondary" leadingIcon={copied === key ? "fa-check" : "fa-copy"} onClick={() => void copy(key, text)}>
                {copied === key ? "Copiado" : "Copiar"}
            </Button>
        </div>
    );

    if (info.isPending) return <p className="text-sm text-fg-secondary">Cargando…</p>;
    if (info.isError || !info.data) return <p role="alert" className="text-sm text-status-danger">No se pudo cargar el conector.</p>;

    return (
        <div className="space-y-4">
            <p className="text-sm text-fg-secondary">Úsala desde Claude, ChatGPT, Gemini o cualquier IA compatible con MCP.</p>

            <section className="space-y-2">
                <h3 className="text-xs font-semibold text-fg-secondary">Dirección del conector</h3>
                {copyBox("url", url)}
                {local && <p className="text-xs text-status-danger">Esta dirección es local: solo funciona si tu IA corre en este mismo equipo.</p>}
            </section>

            <section className="space-y-3 rounded-ds-lg border border-line p-3">
                <div role="group" aria-label="Elige tu IA" className="grid grid-cols-5 gap-2">
                    {apps.map((item) => (
                        <button key={item.key} type="button" aria-pressed={item.key === app.key} onClick={() => setSelected(item.key)}
                                className={cn(
                                    "flex flex-col items-center gap-1 rounded-ds-md border px-1 py-2 text-xs font-semibold transition-colors duration-fast",
                                    item.key === app.key ? "border-accent bg-accent-soft text-accent-deep" : "border-line bg-surface text-fg-secondary hover:bg-surface-soft",
                                )}>
                            <span className="text-xl leading-none">{item.icon}</span>{item.label}
                        </button>
                    ))}
                </div>
                <ol className="space-y-2">
                    {app.steps.map((step, index) => (
                        <li key={index} className="flex items-start gap-2 text-sm text-fg-secondary">
                            <span aria-hidden="true" className="flex size-5 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-bold text-accent-deep">{index + 1}</span>
                            <span>{step}</span>
                        </li>
                    ))}
                </ol>
                {app.command && copyBox(app.key, app.command)}
                {app.open && (
                    <Button asChild size="sm" variant="secondary">
                        <a href={app.open.href} target="_blank" rel="noreferrer" onClick={() => void copy("url", url)}>
                            <Icon name="fa-arrow-up-right-from-square"/>{app.open.label}
                        </a>
                    </Button>
                )}
            </section>
        </div>
    );
};
