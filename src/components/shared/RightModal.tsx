import {ReactNode} from "react";
import {Drawer} from "../overlay/Drawer.tsx";

export type RightModalParams = {
    title: string;
    isOpen: boolean;
    backdrop?: boolean;
    className?: string;
    children: ReactNode;
    onClose: VoidFunction;
};

/** Adaptador con la API histórica sobre `Drawer` (foco atrapado, Escape, aria-modal y retorno de foco). */
export const RightModal = ({title, isOpen, backdrop = true, className, children, onClose}: RightModalParams) => (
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
