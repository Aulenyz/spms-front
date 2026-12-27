import {ReactNode} from "react";
import {cn} from "../../../lib/cn.ts";

const tones = {
    success: "bg-status-success",
    warning: "bg-status-warning",
    danger: "bg-status-danger",
    info: "bg-status-info",
    partial: "bg-[var(--partial)]",
    muted: "bg-[var(--text-tertiary)]",
};

export type StatusTone = keyof typeof tones;

/** Estado de un registro en tablas y fichas: punto de color y texto. */
export const StatusDot = ({tone = "muted", children}: { tone?: StatusTone; children: ReactNode }) => (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
        <span aria-hidden="true" className={cn("h-2.5 w-2.5 shrink-0 rounded-full", tones[tone])}/>
        {children}
    </span>
);
