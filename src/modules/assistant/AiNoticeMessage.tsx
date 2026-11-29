import {AiNotice} from "./aiErrors.ts";

/** Aviso bajo un botón "Sugerir": límite, IA caída o error; con reintento cuando tiene sentido. */
export const AiNoticeMessage = ({notice, onRetry, busy = false}: { notice: AiNotice | null; onRetry?: () => void; busy?: boolean }) => {
    if (!notice) return null;
    return (
        <p role="status" className="mt-1 flex flex-wrap items-center gap-2 text-xs" style={{color: "var(--warning)"}}>
            <span><i className="fa fa-triangle-exclamation me-1" aria-hidden="true"/>{notice.message}</span>
            {notice.retryable && onRetry && (
                <button type="button" className="font-semibold underline" onClick={onRetry} disabled={busy}>Reintentar</button>
            )}
        </p>
    );
};
