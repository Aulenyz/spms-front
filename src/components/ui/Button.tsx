import {ButtonHTMLAttributes, forwardRef} from "react";
import {VariantProps} from "class-variance-authority";
import {Slot} from "radix-ui";
import {cn} from "../../lib/cn.ts";
import {Icon, IconName} from "./Icon.tsx";
import {buttonVariants} from "./buttonVariants.ts";

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonVariants> & {
    /** Muestra un indicador, deshabilita el botón (evita doble envío) y marca `aria-busy`. */
    loading?: boolean;
    leadingIcon?: IconName;
    trailingIcon?: IconName;
    /** Renderiza el hijo (por ejemplo un `<Link>`) con el estilo del botón. */
    asChild?: boolean;
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
    ({variant, size, loading = false, leadingIcon, trailingIcon, asChild = false, className, children, disabled, type = "button", ...props}, ref) => {
        const classes = cn(buttonVariants({variant, size}), className);

        if (asChild) {
            return <Slot.Root ref={ref} className={classes} {...props}>{children}</Slot.Root>;
        }

        return (
            <button
                ref={ref}
                type={type}
                className={classes}
                disabled={disabled || loading}
                aria-busy={loading || undefined}
                {...props}
            >
                {loading
                    ? <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"/>
                    : leadingIcon && <Icon name={leadingIcon}/>}
                {children}
                {trailingIcon && !loading && <Icon name={trailingIcon}/>}
            </button>
        );
    },
);
Button.displayName = "Button";

export type IconButtonProps = Omit<ButtonProps, "children" | "leadingIcon" | "trailingIcon" | "asChild"> & {
    icon: IconName;
    /** Nombre accesible obligatorio (también se muestra como título). */
    label: string;
};

const iconButtonSize = {sm: "w-8 px-0", md: "w-10 px-0", lg: "w-11 px-0"} as const;

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
    ({icon, label, size = "md", variant = "ghost", className, ...props}, ref) => (
        <Button
            ref={ref}
            variant={variant}
            size={size}
            aria-label={label}
            title={label}
            className={cn(iconButtonSize[size ?? "md"], className)}
            {...props}
        >
            <Icon name={icon}/>
        </Button>
    ),
);
IconButton.displayName = "IconButton";
