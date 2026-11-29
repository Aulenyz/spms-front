import {Optional} from "../../../domain/types/steoreotype.ts";
import clsx from "clsx";

export const ErrorMessage = (props: { message: Optional<string>, className?: string }) => {
    return (
        props.message && (
            <div
                role="alert"
                className={clsx(props.className, "flex items-center gap-1 p-3 mb-4 text-sm font-medium text-status-danger rounded-ds-md bg-status-danger-soft")}>
                <i className="fa fa-warning" aria-hidden="true"/>
                {props.message}
            </div>
        )
    )
}