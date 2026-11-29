import {cloneElement, isValidElement, ReactElement, ReactNode} from "react";
import {cn} from "../../lib/cn.ts";
import {Icon} from "../ui/Icon.tsx";
import {fieldAria, useFieldIds} from "./fieldIds.ts";

export type FieldControlProps = {
    id: string;
    describedBy?: string;
    invalid: boolean;
};

type FormFieldProps = {
    label: string;
    /** Id del control; se genera con `useId` si se omite. El hijo lo recibe junto con `aria-describedby`. */
    htmlFor?: string;
    required?: boolean;
    hint?: string;
    error?: string;
    className?: string;
    children: ReactNode | ((props: FieldControlProps) => ReactNode);
};

export const FormField = ({label, htmlFor, required, hint, error, className, children}: FormFieldProps) => {
    const ids = useFieldIds(htmlFor);
    const describedBy = fieldAria(ids, {hint: Boolean(hint) && !error, error: Boolean(error)})["aria-describedby"];
    const control: FieldControlProps = {id: ids.id, describedBy, invalid: Boolean(error)};

    let content: ReactNode;
    if (typeof children === "function") {
        content = children(control);
    } else if (isValidElement(children)) {
        content = cloneElement(children as ReactElement<Record<string, unknown>>, {
            id: ids.id,
            "aria-describedby": describedBy,
            "aria-invalid": error ? true : undefined,
            "aria-required": required || undefined,
        });
    } else {
        content = children;
    }

    return (
        <div className={cn("space-y-1.5", className)}>
            <label htmlFor={ids.id} className="block text-sm font-medium text-fg">
                {label}
                {required && <span aria-hidden="true" className="ms-0.5 text-status-danger">*</span>}
                {required && <span className="sr-only"> (obligatorio)</span>}
            </label>
            {content}
            {hint && !error && <p id={ids.hintId} className="text-xs text-fg-muted">{hint}</p>}
            {error && (
                <p id={ids.errorId} className="flex items-center gap-1 text-xs font-medium text-status-danger">
                    <Icon name="fa-triangle-exclamation"/>
                    {error}
                </p>
            )}
        </div>
    );
};
