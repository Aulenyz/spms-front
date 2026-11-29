import clsx from "clsx";
import { Optional } from "../../domain/types/steoreotype";
import {fieldAria, useFieldIds} from "../forms/fieldIds.ts";
import {ForwardedRef, forwardRef, ForwardRefExoticComponent, PropsWithoutRef, ReactNode} from "react";

export interface SelectInputParams
    extends PropsWithoutRef<JSX.IntrinsicElements["select"]> {
    label: Optional<string>;
    error: Optional<string>;
    className?: string;
    children: ReactNode;
}

const SelectInputRender = ({ error, label, children, ...props }: SelectInputParams, ref: ForwardedRef<HTMLSelectElement>) => {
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
                                <i className="fa fa-asterisk" />
                            </small>
                        )}
                    </label>
                </div>
            )}

            <select
                ref={ref}
                {...props}
                id={ids.id}
                {...fieldAria(ids, {error: Boolean(error)})}
                className={clsx("select", {"border-status-danger": Boolean(error)})}
            >
                {children}
            </select>
            {error && (
                <p id={ids.errorId} className="mt-1 text-xs font-medium text-status-danger">
                    <i className="fa fa-warning mr-1" aria-hidden="true"/>
                    {error}
                </p>
            )}
        </div>
    );
};

export const SelectInput: ForwardRefExoticComponent<SelectInputParams> =
    forwardRef(SelectInputRender);
