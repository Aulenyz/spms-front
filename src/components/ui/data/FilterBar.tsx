import {forwardRef, InputHTMLAttributes, ReactNode} from "react";
import {DropdownSelect} from "../../io/input/DropdownSelect.tsx";
import {SelectOption} from "../../io/output/Select.tsx";

/** Filtros de una lista: en una fila, a la derecha del título de la tarjeta y sin etiquetas visibles. */
export const FilterBar = ({children}: { children: ReactNode }) => (
    <form onSubmit={(event) => event.preventDefault()} className="flex flex-wrap items-center gap-2.5 lg:justify-end">
        {children}
    </form>
);

/**
 * Desplegable de filtro. `text` es el nombre del filtro (placeholder y nombre accesible); la opción sin valor
 * debe decir qué filtra ("Todos los estados"), porque no hay etiqueta que lo aclare.
 */
export const FilterDropdown = <T extends string, >({text, value, options, onChange, wide, portal = true}: {
    text: string;
    value: T;
    options: { value: T; description: string }[];
    onChange: (value: T) => void;
    /** Para opciones con textos largos. */
    wide?: boolean;
    portal?: boolean;
}) => (
    <div className={wide ? "w-full sm:w-[230px]" : "w-full sm:w-[185px]"}>
        <DropdownSelect text={text} hasError={false} options={options as SelectOption[]} value={value} portal={portal}
                        onSelect={(selected) => onChange(String(selected ?? "") as T)} className="w-full"/>
    </div>
);

/** Buscador de una lista; va al final de los filtros. */
export const SearchInput = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { placeholder: string }>(
    ({placeholder, ...props}, ref) => (
        <label className="input input-sm w-full sm:w-56">
            <i className="fa fa-search me-1" aria-hidden="true"/>
            <input ref={ref} type="text" aria-label={placeholder} placeholder={placeholder} {...props}/>
        </label>
    ),
);
SearchInput.displayName = "SearchInput";
