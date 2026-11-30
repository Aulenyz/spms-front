import {ForwardedRef, forwardRef, useState} from "react";
import clsx from "clsx";
import {InputParams} from "./Input.tsx";
import {fieldAria, useFieldIds} from "../forms/fieldIds.ts";

export const PasswordInput = forwardRef<HTMLInputElement, InputParams>(
    ({label, error, className, ...props}, ref: ForwardedRef<HTMLInputElement>) => {
        const [show, setShow] = useState(false);

        const toggleVisibility = () => setShow(prev => !prev);

        const ids = useFieldIds(props.id);
        const labelClassName = clsx('form-label text-md mb-1', {
            'text-status-danger': Boolean(error),
        });

        return (
            <div className={clsx("relative", className)}>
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
                <div className="relative">
                    <input
                        ref={ref}
                        {...props}
                        id={ids.id}
                        {...fieldAria(ids, {error: Boolean(error)})}
                        type={show ? "text" : "password"}
                        autoComplete="new-password"
                        className={clsx("input input-sm bg-transparent pr-10", {
                            "border-status-danger": Boolean(error),
                        })}
                    />
                    <button
                        type="button"
                        onClick={toggleVisibility}
                        className="absolute inset-y-0 right-2 flex items-center text-gray-500 hover:text-gray-700 transition duration-150 ease-in-out"
                        aria-label={show ? "Ocultar contraseña" : "Mostrar contraseña"}
                        aria-pressed={show}
                    >
                        <i className={clsx("fa", show ? "fa-eye-slash" : "fa-eye", "transition-all duration-300")}/>
                    </button>
                </div>
                {error && (
                    <p id={ids.errorId} className="mt-1 text-xs font-medium text-status-danger">
                        <i className="fa fa-warning mr-1" aria-hidden="true"/>
                        {error}
                    </p>
                )}
            </div>
        );
    }
);
