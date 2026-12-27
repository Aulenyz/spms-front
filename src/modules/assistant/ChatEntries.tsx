import {Fragment, ReactNode} from "react";
import {Link} from "react-router-dom";
import {AssistantChart} from "../../services/assistant/AssistantService.ts";
import {money, PaymentMethodLabel, receiptLink} from "../../domain/billing/Invoice.ts";
import {useAulaChat} from "./useAulaChat.ts";

/**
 * Ruta interna de un enlace, o null si no lleva a una pantalla de la app. Acepta rutas que empiezan por una barra y
 * las direcciones completas de esta misma aplicación; cualquier otra dirección externa no se enlaza.
 */
const appPath = (target: string): string | null => {
    let path = target;
    if (/^https?:\/\//i.test(target)) {
        try {
            const url = new URL(target);
            if (url.origin !== window.location.origin) return null;
            path = url.pathname + url.search + url.hash;
        } catch {
            return null;
        }
    }
    return /^\/(?!\/)[\w\-/?=&.#%]*$/.test(path) ? path : null;
};

const tableCells = (line: string) => line.trim().replace(/^\||\|$/g, "").split("|").map((cell) => cell.trim());

/** La línea de guiones que separa el encabezado de una tabla de sus filas. */
const isTableDivider = (line = "") => line.includes("|") && tableCells(line).every((cell) => /^:?-+:?$/.test(cell));

const columnAlign = (divider: string) => divider.startsWith(":") && divider.endsWith(":") ? "text-center"
    : divider.endsWith(":") ? "text-right" : "";

/**
 * Texto con **negritas**, enlaces [texto](/ruta) a pantallas de la app, listas con guion y tablas con barras,
 * sin interpretar HTML.
 */
const RichText = ({text}: {text: string}) => {
    const inline = (line: string): ReactNode[] => line.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/g).map((part, index) => {
        if (part.startsWith("**") && part.endsWith("**")) return <strong key={index}>{part.slice(2, -2)}</strong>;
        const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(part);
        if (link) {
            const path = appPath(link[2]);
            return path
                ? <Link key={index} to={path} className="font-semibold underline" style={{color: "var(--accent)"}}>{link[1]}</Link>
                : <Fragment key={index}>{link[1]}</Fragment>;
        }
        return <Fragment key={index}>{part}</Fragment>;
    });
    const lines = text.split("\n").filter((line, index, all) => line.trim() || (index > 0 && all[index - 1].trim()));
    const blocks: ReactNode[] = [];
    for (let index = 0; index < lines.length; index++) {
        const line = lines[index];
        if (line.includes("|") && isTableDivider(lines[index + 1])) {
            const head = tableCells(line);
            const align = tableCells(lines[index + 1]).map(columnAlign);
            const rows: string[][] = [];
            let next = index + 2;
            while (next < lines.length && lines[next].includes("|")) rows.push(tableCells(lines[next++]));
            blocks.push(
                <div key={index} className="overflow-x-auto rounded-xl border" tabIndex={0} role="region"
                     aria-label={`Tabla: ${head.join(", ").replace(/\*\*/g, "")}`}
                     style={{borderColor: "var(--border-soft)", background: "var(--surface)"}}>
                    <table className="table-shell">
                        <thead>
                        <tr>{head.map((cell, column) => <th key={column} scope="col" className={align[column]}>{inline(cell)}</th>)}</tr>
                        </thead>
                        <tbody>
                        {rows.map((row, position) => (
                            <tr key={position}>
                                {head.map((_, column) => (
                                    <td key={column} className={`${align[column] ?? ""} ${(row[column]?.length ?? 0) <= 30 ? "whitespace-nowrap" : "min-w-[16rem]"}`}>
                                        {inline(row[column] ?? "")}
                                    </td>
                                ))}
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>,
            );
            index = next - 1;
            continue;
        }
        const bullet = /^\s*[-•*]\s+/.exec(line);
        if (!line.trim()) blocks.push(<div key={index} className="h-1"/>);
        else if (/^\s*-{3,}\s*$/.test(line)) blocks.push(<hr key={index} style={{borderColor: "var(--border-soft)"}}/>);
        else blocks.push(bullet
            ? <div key={index} className="flex gap-2 ps-1"><span aria-hidden="true">•</span><span>{inline(line.slice(bullet[0].length))}</span></div>
            : <p key={index}>{inline(line)}</p>);
    }
    return <div className="space-y-1.5">{blocks}</div>;
};

/** Los mensajes de una conversación, con sus gráficas y los pagos que Aula dejó por confirmar. */
export const ChatEntries = ({chat, renderChart, locked}: {
    chat: ReturnType<typeof useAulaChat>;
    renderChart: (chart: AssistantChart) => ReactNode;
    /** Mientras se abre otra conversación no se actúa sobre la que está a la vista. */
    locked?: boolean;
}) => {
    const {entries} = chat;
    return (
        <>
            {entries.map((entry) => (
                <div key={entry.id} data-role={entry.role} className={entry.role === "user" ? "flex justify-end" : "space-y-2"}>
                    <div className={entry.role === "user" ? "max-w-[85%] rounded-2xl rounded-br-md px-3.5 py-2 text-white" : "max-w-[95%]"}
                         style={entry.role === "user" ? {background: "var(--accent)"} : {color: entry.failed ? "var(--danger)" : "var(--text-primary)"}}>
                        {entry.role === "user" ? <p className="whitespace-pre-wrap">{entry.content}</p> : <RichText text={entry.content}/>}
                    </div>
                    {entry.failed && entry.retryable && entry === entries[entries.length - 1] && (
                        <button type="button" className="btn btn-xs" onClick={chat.retry} disabled={chat.pending || locked}>
                            <i className="fa fa-rotate-right me-1" aria-hidden="true"/>Reintentar
                        </button>
                    )}
                    {entry.charts?.map((chart, index) => <Fragment key={index}>{renderChart(chart)}</Fragment>)}
                    {entry.unkeptDraft && (
                        <p className="text-xs" style={{color: "var(--text-tertiary)"}}>
                            Aquí hubo un pago por confirmar y el historial no lo conserva. Revisa en Pagos si se registró antes de pedirlo de nuevo.
                        </p>
                    )}
                    {entry.drafts?.map((draft, index) => {
                        const state = entry.draftStates?.[index] ?? {status: "pending"};
                        return (
                            <article key={index} className="rounded-2xl border p-3.5" style={{borderColor: "var(--border-soft)", background: "var(--surface-muted)"}}>
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <span className="text-[11px] font-bold uppercase tracking-[0.08em]" style={{color: "var(--text-tertiary)"}}>Pago por confirmar</span>
                                        <strong className="block" style={{color: "var(--text-primary)"}}>{draft.studentName}</strong>
                                        <span className="text-xs" style={{color: "var(--text-secondary)"}}>
                                            {PaymentMethodLabel[draft.method]}{draft.reference && ` · Ref. ${draft.reference}`}
                                        </span>
                                    </div>
                                    <strong className="text-base" style={{color: "var(--text-primary)"}}>{money.format(draft.total)}</strong>
                                </div>
                                <ul className="mt-2 space-y-0.5 text-xs" style={{color: "var(--text-secondary)"}}>
                                    {draft.lines.map((line) => (
                                        <li key={line.invoiceId} className="flex justify-between gap-3">
                                            <span>{line.description || line.invoiceNumber} <span style={{color: "var(--text-tertiary)"}}>({line.invoiceNumber})</span></span>
                                            <span>{money.format(line.amount)}</span>
                                        </li>
                                    ))}
                                </ul>
                                <div className="mt-3 flex items-center justify-end gap-2">
                                    {state.status === "done" ? (
                                        <Link to={receiptLink(state.receiptNumber ?? "")} className="text-xs font-semibold" style={{color: "var(--success)"}}>
                                            <i className="fa fa-check me-1"/>Registrado: recibo {state.receiptNumber}
                                        </Link>
                                    ) : state.status === "discarded" ? (
                                        <span className="text-xs" style={{color: "var(--text-tertiary)"}}>Descartado</span>
                                    ) : (
                                        <>
                                            {state.status === "error" && <span className="me-auto text-xs" style={{color: "var(--danger)"}}>{state.error}</span>}
                                            <button type="button" className="btn btn-xs" disabled={locked || state.status === "saving"}
                                                    onClick={() => chat.updateDraft(entry.id, index, {status: "discarded"})}>Descartar</button>
                                            <button type="button" className="btn btn-xs btn-primary" disabled={locked || state.status === "saving"}
                                                    onClick={() => void chat.confirmDraft(entry.id, index, draft)}>
                                                {state.status === "saving" ? <i className="fa fa-spinner fa-spin"/> : <i className="fa fa-check"/>}
                                                Confirmar pago
                                            </button>
                                        </>
                                    )}
                                </div>
                            </article>
                        );
                    })}
                </div>
            ))}
            {chat.pending && (
                <p className="flex items-center gap-2 text-xs" style={{color: "var(--text-tertiary)"}}>
                    <i className="fa fa-circle-notch fa-spin"/>Consultando…
                </p>
            )}
        </>
    );
};
