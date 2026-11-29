import {ForwardedRef, forwardRef, ForwardRefExoticComponent, JSX, PropsWithoutRef} from 'react';
import clsx from "clsx";
import {Optional} from "../../domain/types/steoreotype.ts";
import {fieldAria, useFieldIds} from "../forms/fieldIds.ts";

export interface InputParams extends PropsWithoutRef<JSX.IntrinsicElements["input"]> {
    isPassword?: boolean;
    className?: string;
    label: Optional<string>;
    error: Optional<string>
}

export interface SimpleInputParams extends PropsWithoutRef<JSX.IntrinsicElements["input"]> {
    error?: boolean;
}

const InputRender = ({error, label, isPassword, ...props}: InputParams, ref: ForwardedRef<HTMLInputElement>) => {
    const ids = useFieldIds(props.id);
    const labelClassName: string = clsx('form-label text-md mb-1', {
        'text-status-danger': Boolean(error),
    });

    return (
        <div className={clsx('relative', props.className)}>
            {label && (
                <div className="relative w-fit">
                    <label htmlFor={ids.id} className={labelClassName}>
                        {label}
                        {props.required && <small className="text-4xs absolute -right-2">
                            <i className="fa fa-asterisk"/>
                        </small>}
                    </label>
                </div>
            )}
            <input ref={ref} autoComplete={isPassword ? 'new-password' : 'off'} {...props}
                   id={ids.id} required={false} aria-required={props.required || undefined}
                   {...fieldAria(ids, {error: Boolean(error)})}
                   className={clsx('input bg-transparent', {
                'border-status-danger': Boolean(error)
            })}/>

            {error &&
                (
                    <p id={ids.errorId} className="mt-1 text-xs font-medium text-status-danger">
                        <i className="fa fa-warning mr-1" aria-hidden="true"/>
                        {error}
                    </p>
                )
            }
        </div>
    );
}

export const Input: ForwardRefExoticComponent<InputParams> = forwardRef(InputRender);

const SimpleInputRender = ({error, ...props}: SimpleInputParams, ref: ForwardedRef<HTMLInputElement>) => {
    return (
        <input ref={ref} autoComplete="off" {...props}
               className={clsx(props.className, 'form-control bg-transparent', {'is-invalid': Boolean(error)})}/>
    );
}

export const SimpleInput: ForwardRefExoticComponent<SimpleInputParams> = forwardRef(SimpleInputRender);
