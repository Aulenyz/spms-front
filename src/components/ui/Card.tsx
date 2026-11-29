import {createElement, HTMLAttributes, ReactNode} from "react";
import {cva, VariantProps} from "class-variance-authority";
import {cn} from "../../lib/cn.ts";

const cardVariants = cva("rounded-ds-xl border border-line text-fg", {
    variants: {
        tone: {
            default: "bg-surface",
            muted: "bg-surface-muted",
            accent: "bg-accent-soft",
        },
        padding: {none: "", sm: "p-4", md: "p-4 sm:p-6"},
        elevated: {true: "shadow-ds-card", false: ""},
    },
    defaultVariants: {tone: "default", padding: "md", elevated: false},
});

type CardProps = HTMLAttributes<HTMLElement> & VariantProps<typeof cardVariants> & {
    as?: "section" | "div" | "article";
};

type CardHeaderProps = {title: string; description?: string; actions?: ReactNode; className?: string};

const CardRoot = ({as = "section", tone, padding, elevated, className, ...props}: CardProps) =>
    createElement(as, {className: cn(cardVariants({tone, padding, elevated}), className), ...props});

const CardHeader = ({title, description, actions, className}: CardHeaderProps) => (
    <header className={cn("mb-4 flex flex-wrap items-start justify-between gap-3", className)}>
        <div className="min-w-0">
            <h2 className="text-lg font-semibold text-fg">{title}</h2>
            {description && <p className="mt-0.5 text-sm text-fg-secondary">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
);

const CardBody = ({className, ...props}: HTMLAttributes<HTMLDivElement>) => (
    <div className={cn("space-y-4", className)} {...props}/>
);

const CardFooter = ({className, ...props}: HTMLAttributes<HTMLElement>) => (
    <footer className={cn("mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-line pt-4", className)} {...props}/>
);

export const Card = Object.assign(CardRoot, {Header: CardHeader, Body: CardBody, Footer: CardFooter});
