import {SkeletonRows} from "../Skeleton.tsx";
import {LoadError} from "./LoadError.tsx";

type FallbackQuery = {
    data: unknown;
    error: unknown;
    isPending: boolean;
    isError: boolean;
    refetch: () => unknown;
};

/** Lo que se muestra mientras una consulta no tiene datos: la carga o el error. `null` cuando ya hay datos. */
export const queryFallback = (query: FallbackQuery, errorTitle: string, rows = 5) => {
    if (query.isPending) return <SkeletonRows rows={rows} className="p-4"/>;
    if (query.isError && query.data === undefined) {
        return <LoadError title={errorTitle} error={query.error} onRetry={() => void query.refetch()}/>;
    }
    return null;
};
