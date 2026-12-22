import {forwardRef, InputHTMLAttributes, ReactNode} from "react";
import clsx from "clsx";

/** Párrafo que explica, en una frase simple, qué se define en una pestaña. */
export const TabIntro = ({icon, title, children}: { icon: string; title: string; children: ReactNode }) => (
    <div className="flex items-start gap-3 rounded-xl px-4 py-3" style={{background: "var(--accent-soft)"}}>
        <i className={`fa ${icon} mt-0.5`} style={{color: "var(--accent)"}} aria-hidden="true"/>
        <div className="space-y-0.5 text-sm">
            <p className="font-semibold" style={{color: "var(--text-primary)"}}>{title}</p>
            <p style={{color: "var(--text-secondary)"}}>{children}</p>
        </div>
    </div>
);

/** Con `forwardRef`: react-hook-form necesita la referencia del campo para poder restablecerlo. */
export const NumberInput = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>((props, ref) =>
    <input ref={ref} type="number" inputMode="decimal" className="input input-sm w-full" {...props}/>);
NumberInput.displayName = "NumberInput";

type ChoiceCardProps = Omit<InputHTMLAttributes<HTMLInputElement>, "title"> & {
    title: string;
    description: string;
    /** Ejemplo corto con números, para ver el efecto de la opción. */
    example?: string;
    selected: boolean;
};

/** Opción de selección única con título y explicación (radio). */
export const ChoiceCard = forwardRef<HTMLInputElement, ChoiceCardProps>(({title, description, example, selected, className, ...input}, ref) => (
    <label className={clsx("flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm transition", className)}
           style={{
               borderColor: selected ? "var(--accent)" : "var(--border-soft)",
               background: selected ? "var(--accent-soft)" : "var(--surface)",
           }}>
        <input ref={ref} type="radio" className="mt-1 h-4 w-4" {...input}/>
        <span className="space-y-1">
            <span className="block font-semibold" style={{color: "var(--text-primary)"}}>{title}</span>
            <span className="block" style={{color: "var(--text-secondary)"}}>{description}</span>
            {example && <span className="block text-xs" style={{color: "var(--text-tertiary)"}}><i className="fa fa-lightbulb me-1" aria-hidden="true"/>{example}</span>}
        </span>
    </label>
));
ChoiceCard.displayName = "ChoiceCard";

/** Texto de ayuda bajo un grupo de campos. */
export const HelpText = ({children}: { children: ReactNode }) => (
    <p className="text-xs" style={{color: "var(--text-tertiary)"}}>{children}</p>
);
