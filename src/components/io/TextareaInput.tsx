import clsx from "clsx";
import {Optional} from "../../domain/types/steoreotype";
import {fieldAria, useFieldIds} from "../forms/fieldIds.ts";
import {ForwardedRef, forwardRef, ForwardRefExoticComponent, PropsWithoutRef} from "react";

export interface TextareaInputParams
    extends PropsWithoutRef<JSX.IntrinsicElements["textarea"]> {
    label: Optional<string>;
    error: Optional<string>;
    className?: string;
}

const TextareaInputRender = ({error, label, ...props}: TextareaInputParams, ref: ForwardedRef<HTMLTextAreaElement>) => {
    const ids = useFieldIds(props.id);
    const labelClassName = clsx("form-label text-md mb-1", {
        "text-status-danger": Boolean(error),
    });

    return (
        <div className={clsx("relative", props.className)}>
            {label && (
                <div className="relative w-fit">
                    <label htmlFor={ids.id} className={labelClassName}>
                        {label}
                        {props.required && (
                            <small className="text-4xs absolute -right-2">
                                <i className="fa fa-asterisk"/>
                            </small>
                        )}
                    </label>
                </div>
            )}
            <textarea
                ref={ref}
                {...props}
                id={ids.id}
                {...fieldAria(ids, {error: Boolean(error)})}
                rows={props.rows ?? 4}
                className={clsx("input h-auto min-h-[7rem] w-full bg-transparent resize-none py-3 leading-relaxed",
                    {
                        "border-status-danger": Boolean(error),
                    })}
            />
            {error && (
                <p id={ids.errorId} className="mt-1 text-xs font-medium text-status-danger">
                    <i className="fa fa-warning mr-1" aria-hidden="true"/>
                    {error}
                </p>
            )}
        </div>
    );
};

export const TextareaInput: ForwardRefExoticComponent<TextareaInputParams> =
    forwardRef(TextareaInputRender);
