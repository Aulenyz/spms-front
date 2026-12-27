import {ReactNode} from "react";
import {EmptyState} from "../feedback/EmptyState.tsx";
import {LoadError} from "../feedback/LoadError.tsx";
import {SkeletonRows} from "../Skeleton.tsx";

type ListStateProps = {
    loading?: boolean;
    /** Fallo de carga sin datos que mostrar. */
    failed?: boolean;
    error?: unknown;
    onRetry?: () => void;
    errorTitle?: string;
    empty?: boolean;
    emptyTitle: string;
    emptyDescription?: string;
    icon?: string;
    action?: ReactNode;
};

/** Cargando, error o sin resultados de un listado; no pinta nada cuando hay datos que mostrar. */
export const ListState = ({
    loading,
    failed,
    error,
    onRetry,
    errorTitle = "No se pudieron cargar los datos",
    empty,
    emptyTitle,
    emptyDescription = "Prueba otros filtros para ver más resultados.",
    icon,
    action,
}: ListStateProps) => {
    if (loading) return <SkeletonRows rows={6} className="p-4"/>;
    if (failed) return <LoadError title={errorTitle} error={error} onRetry={() => onRetry?.()}/>;
    return empty ? <EmptyState title={emptyTitle} description={emptyDescription} icon={icon} action={action}/> : null;
};

/** El mismo estado dentro del `tbody` de una tabla. */
export const TableState = ({colSpan, ...state}: ListStateProps & {colSpan: number}) => {
    if (!state.loading && !state.failed && !state.empty) return null;

    return (
        <tr>
            <td colSpan={colSpan}>
                <ListState {...state}/>
            </td>
        </tr>
    );
};
