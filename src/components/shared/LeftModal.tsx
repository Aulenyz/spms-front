import {ReactNode} from "react";
import {Drawer} from "../overlay/Drawer.tsx";

export type LeftModalParams = {
    title: string;
    isOpen: boolean;
    backdrop?: boolean;
    className?: string;
    children: ReactNode;
    onClose: VoidFunction;
};

/**
 * Adaptador con la API histórica sobre `Drawer` (foco atrapado, Escape, aria-modal y retorno de foco).
 * Los paneles de crear y editar entran siempre por la derecha, también los que aún usan este nombre.
 */
export const LeftModal = ({title, isOpen, backdrop = true, className, children, onClose}: LeftModalParams) => (
    <Drawer
        side="right"
        open={isOpen}
        onOpenChange={(open) => !open && onClose()}
        title={title}
        backdrop={backdrop}
        className={className}
    >
        {children}
    </Drawer>
);
