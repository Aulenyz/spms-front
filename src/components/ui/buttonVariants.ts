import {cva} from "class-variance-authority";

export const buttonVariants = cva(
    [
        "inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap rounded-ds-md font-semibold",
        "transition-colors duration-fast ease-standard",
        "disabled:pointer-events-none disabled:opacity-50 aria-busy:cursor-progress",
    ],
    {
        variants: {
            variant: {
                primary: "bg-accent text-fg-onaccent hover:bg-accent-deep",
                secondary: "border border-line-strong bg-surface text-fg hover:bg-surface-soft",
                ghost: "text-fg-secondary hover:bg-surface-soft hover:text-fg",
                danger: "bg-status-danger text-white hover:opacity-90",
            },
            size: {
                sm: "h-8 px-3 text-sm",
                md: "h-10 px-4 text-sm",
                lg: "h-11 px-5 text-base",
            },
        },
        defaultVariants: {variant: "primary", size: "md"},
    },
);
