import {HTMLAttributes} from "react";
import {cva, VariantProps} from "class-variance-authority";
import {cn} from "../../lib/cn.ts";
import {Icon, IconName} from "./Icon.tsx";

const badgeVariants = cva(
    "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold",
    {
        variants: {
            tone: {
                neutral: "bg-surface-soft text-fg-secondary",
                success: "bg-status-success-soft text-status-success",
                warning: "bg-status-warning-soft text-status-warning",
                danger: "bg-status-danger-soft text-status-danger",
                info: "bg-status-info-soft text-status-info",
                accent: "bg-accent-soft text-accent-deep",
            },
        },
        defaultVariants: {tone: "neutral"},
    },
);

type BadgeProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & VariantProps<typeof badgeVariants> & {
    icon?: IconName;
    dot?: boolean;
    /** Siempre texto: el estado nunca se comunica solo con color. */
    children: string;
};

export const Badge = ({tone, icon, dot, className, children, ...props}: BadgeProps) => (
    <span className={cn(badgeVariants({tone}), className)} {...props}>
        {dot && <span aria-hidden="true" className="size-1.5 rounded-full bg-current"/>}
        {icon && <Icon name={icon}/>}
        {children}
    </span>
);
