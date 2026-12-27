import {ReactNode} from "react";
import {Dialog as DialogPrimitive} from "radix-ui";
import {cn} from "../../lib/cn.ts";
import {IconButton} from "../ui/Button.tsx";
import {keepOpenOnSafeTargets} from "./safeTargets.ts";
import {currentTone} from "./currentTone.ts";
import {useRestoreFocus} from "./useRestoreFocus.ts";

export type DrawerProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: string;
    description?: string;
    side?: "right" | "left";
    /** Si es false no se muestra el velo oscuro (el panel sigue siendo modal). */
    backdrop?: boolean;
    dismissible?: boolean;
    /** Clases del panel; el ancho lo define quien lo usa (por ejemplo `w-[420px]`). */
    className?: string;
    children: ReactNode;
};

/** Panel lateral modal: trampa de foco, retorno del foco al disparador, Escape y bloqueo de scroll (Radix). */
export const Drawer = ({
    open, onOpenChange, title, description, side = "right", backdrop = true, dismissible = true, className, children,
}: DrawerProps) => {
    const onCloseAutoFocus = useRestoreFocus(open);
    return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
        <DialogPrimitive.Portal>
            <DialogPrimitive.Overlay
                className={cn("fixed inset-0 z-overlay", backdrop && "bg-black/50 data-[state=open]:animate-fade-in data-[state=closed]:animate-fade-out")}
            />
            <DialogPrimitive.Content
                data-tone={currentTone()}
                {...(description ? {} : {"aria-describedby": undefined})}
                className={cn(
                    "fixed top-0 z-modal flex h-full max-w-full flex-col bg-surface-overlay text-fg shadow-modal focus:outline-none",
                    side === "right"
                        ? "right-0 data-[state=open]:animate-slide-in-right data-[state=closed]:animate-slide-out-right"
                        : "left-0 data-[state=open]:animate-slide-in-left data-[state=closed]:animate-slide-out-left",
                    className,
                )}
                onInteractOutside={(event) => {
                    keepOpenOnSafeTargets(event);
                    if (!dismissible) event.preventDefault();
                }}
                onCloseAutoFocus={onCloseAutoFocus}
                onEscapeKeyDown={(event) => !dismissible && event.preventDefault()}
            >
                <div className="flex h-full flex-col p-4">
                    <div className="mb-4 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                            <DialogPrimitive.Title className="text-xl font-semibold text-fg">{title}</DialogPrimitive.Title>
                            {description && (
                                <DialogPrimitive.Description className="mt-1 text-sm text-fg-secondary">{description}</DialogPrimitive.Description>
                            )}
                        </div>
                        <DialogPrimitive.Close asChild>
                            <IconButton icon="fa-times" label="Cerrar" variant="ghost" size="sm" className="shrink-0 rounded-full"/>
                        </DialogPrimitive.Close>
                    </div>
                    {children}
                </div>
            </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
    );
};
