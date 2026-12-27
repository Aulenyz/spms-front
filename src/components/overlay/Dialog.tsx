import {ReactNode} from "react";
import {Dialog as DialogPrimitive} from "radix-ui";
import {cva, VariantProps} from "class-variance-authority";
import {cn} from "../../lib/cn.ts";
import {IconButton} from "../ui/Button.tsx";
import {keepOpenOnSafeTargets} from "./safeTargets.ts";
import {currentTone} from "./currentTone.ts";
import {useRestoreFocus} from "./useRestoreFocus.ts";

const panelVariants = cva(
    "flex max-h-[min(820px,calc(100vh-2rem))] w-full flex-col overflow-hidden rounded-ds-xl border border-line bg-surface-overlay text-fg shadow-modal animate-pop-in focus:outline-none",
    {
        variants: {
            size: {
                sm: "max-w-[25rem]",
                md: "max-w-[35rem]",
                lg: "max-w-[45rem]",
                xl: "max-w-[60rem]",
            },
        },
    },
);

export type DialogProps = VariantProps<typeof panelVariants> & {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: string;
    description?: string;
    footer?: ReactNode;
    /** Si es false, no tiene botón de cerrar ni se cierra con Escape o al hacer clic fuera. */
    dismissible?: boolean;
    /** Clases del panel (por ejemplo, un ancho máximo concreto cuando no se usa `size`). */
    className?: string;
    /** Clases del fondo (por ejemplo, para ocultar del todo la pantalla). */
    overlayClassName?: string;
    /** Clases del cuerpo con scroll; por defecto `p-6`. */
    contentClassName?: string;
    children: ReactNode;
};

export const Dialog = ({
    open, onOpenChange, title, description, footer, dismissible = true, size, className, overlayClassName, contentClassName, children,
}: DialogProps) => {
    const onCloseAutoFocus = useRestoreFocus(open);
    return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
        <DialogPrimitive.Portal>
            <DialogPrimitive.Overlay
                className={cn("fixed inset-0 z-modal grid place-items-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm animate-fade-in", overlayClassName)}
            >
                <DialogPrimitive.Content
                    data-tone={currentTone()}
                    {...(description ? {} : {"aria-describedby": undefined})}
                    className={cn(panelVariants({size}), className)}
                    onInteractOutside={(event) => {
                        keepOpenOnSafeTargets(event);
                        if (!dismissible) event.preventDefault();
                    }}
                    onCloseAutoFocus={onCloseAutoFocus}
                onEscapeKeyDown={(event) => !dismissible && event.preventDefault()}
                >
                    <header className="flex items-start justify-between gap-5 border-b border-line px-6 py-5">
                        <div className="min-w-0">
                            <DialogPrimitive.Title className="text-xl font-bold text-fg">{title}</DialogPrimitive.Title>
                            {description && (
                                <DialogPrimitive.Description className="mt-1 text-sm text-fg-secondary">
                                    {description}
                                </DialogPrimitive.Description>
                            )}
                        </div>
                        {dismissible && (
                            <DialogPrimitive.Close asChild>
                                <IconButton icon="fa-times" label="Cerrar" variant="ghost" size="sm" className="shrink-0"/>
                            </DialogPrimitive.Close>
                        )}
                    </header>
                    <div className={cn("overflow-y-auto", contentClassName ?? "p-6")}>{children}</div>
                    {footer && <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-line px-6 py-4">{footer}</footer>}
                </DialogPrimitive.Content>
            </DialogPrimitive.Overlay>
        </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
    );
};
