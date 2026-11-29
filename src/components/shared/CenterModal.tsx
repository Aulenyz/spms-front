import {ReactNode} from "react";
import {Dialog} from "../overlay/Dialog.tsx";

type CenterModalProps = {
    title: string;
    description?: string;
    isOpen: boolean;
    className?: string;
    contentClassName?: string;
    children: ReactNode;
    onClose: VoidFunction;
};

/** Adaptador con la API histórica sobre `Dialog` (foco atrapado, Escape, aria-modal y retorno de foco). */
export const CenterModal = ({title, description, isOpen, className, contentClassName, children, onClose}: CenterModalProps) => (
    <Dialog
        open={isOpen}
        onOpenChange={(open) => !open && onClose()}
        title={title}
        description={description}
        className={className}
        contentClassName={contentClassName}
    >
        {children}
    </Dialog>
);
