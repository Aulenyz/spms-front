import {apiErrorMessage} from "../../../app/query/queryClient.ts";
import {Button} from "../Button.tsx";
import {EmptyState} from "./EmptyState.tsx";

type LoadErrorProps = {
    title: string;
    error: unknown;
    onRetry: () => void;
    compact?: boolean;
};

/** Fallo de carga con reintento, para no presentarlo como una lista sin datos. */
export const LoadError = ({title, error, onRetry, compact}: LoadErrorProps) => (
    <EmptyState variant="error" title={title} compact={compact}
                description={apiErrorMessage(error, "Revisa tu conexión e inténtalo de nuevo.")}
                action={<Button size="sm" variant="secondary" leadingIcon="fa-rotate-right" onClick={onRetry}>Reintentar</Button>}/>
);
