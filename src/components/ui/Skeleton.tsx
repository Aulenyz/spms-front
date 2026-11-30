import {HTMLAttributes} from "react";
import {cn} from "../../lib/cn.ts";

/** Marcador de carga con la forma del contenido; reservar altura evita saltos de layout. */
export const Skeleton = ({className, ...props}: HTMLAttributes<HTMLDivElement>) => (
    <div aria-hidden="true" className={cn("animate-pulse rounded-ds-sm bg-surface-soft", className)} {...props}/>
);

export const SkeletonRows = ({rows = 5, className}: {rows?: number; className?: string}) => (
    <div role="status" aria-label="Cargando" className={cn("space-y-3", className)}>
        {Array.from({length: rows}, (_, index) => <Skeleton key={index} className="h-10 w-full"/>)}
    </div>
);

export const SkeletonCard = ({className}: {className?: string}) => (
    <div role="status" aria-label="Cargando" className={cn("space-y-3 rounded-ds-xl border border-line bg-surface p-5", className)}>
        <Skeleton className="h-5 w-1/3"/>
        <Skeleton className="h-4 w-full"/>
        <Skeleton className="h-4 w-2/3"/>
    </div>
);
