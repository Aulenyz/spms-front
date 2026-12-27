import {ReactNode} from "react";
import {EmptyState} from "../feedback/EmptyState.tsx";
import {LoadError} from "../feedback/LoadError.tsx";
import {SkeletonRows} from "../Skeleton.tsx";

type TableStateProps = {
    colSpan: number;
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

/** Cargando, error o sin resultados dentro del `tbody` de una tabla de listado. */
export const TableState = ({
    colSpan,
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
}: TableStateProps) => {
    if (!loading && !failed && !empty) return null;

    return (
        <tr>
            <td colSpan={colSpan}>
                {loading
                    ? <SkeletonRows rows={6} className="p-4"/>
                    : failed
                        ? <LoadError title={errorTitle} error={error} onRetry={() => onRetry?.()}/>
                        : <EmptyState title={emptyTitle} description={emptyDescription} icon={icon} action={action}/>}
            </td>
        </tr>
    );
};
