import {cn} from "../../lib/cn.ts";

export type StepperStep = {key: string; label: string; /** Marca el paso con un aviso (por ejemplo, campos con error). */ invalid?: boolean};

type StepperProps = {
    steps: StepperStep[];
    /** Índice del paso activo. */
    current: number;
    /** Si se indica, cada paso es un botón que permite saltar a él. */
    onSelect?: (index: number) => void;
    className?: string;
};

/** Indicador de pasos numerado, con una flecha de avance entre pasos, para formularios en varios pasos. */
export const Stepper = ({steps, current, onSelect, className}: StepperProps) => (
    <ol aria-label="Pasos" className={cn("flex items-center", className)}>
        {steps.map((step, index) => {
            const active = index === current;
            const done = index < current && !step.invalid;
            const circle = cn(
                "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                step.invalid ? "bg-status-danger-soft text-status-danger"
                    : active ? "bg-accent text-fg-onaccent"
                        : done ? "bg-accent-soft text-accent-deep" : "bg-surface-soft text-fg-secondary",
            );
            const frame = "flex flex-col items-center gap-1 text-center";
            const content = (
                <>
                    <span className={circle} aria-hidden="true">
                        {step.invalid ? <i className="fa fa-exclamation"/> : done ? <i className="fa fa-check"/> : index + 1}
                    </span>
                    <span className={cn("text-xs font-semibold", active ? "text-fg" : "text-fg-secondary")}>{step.label}</span>
                </>
            );
            return (
                <li key={step.key} className="contents" aria-current={active ? "step" : undefined}>
                    {onSelect
                        ? <button type="button" className={frame} onClick={() => onSelect(index)}>{content}</button>
                        : <div className={frame}>{content}</div>}
                    {index < steps.length - 1 && <i className="fa fa-chevron-right flex-1 text-center text-xs text-fg-muted" aria-hidden="true"/>}
                </li>
            );
        })}
    </ol>
);
