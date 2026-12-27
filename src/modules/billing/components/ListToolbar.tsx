import {ReactNode} from "react";
import {FilterBar, SearchInput} from "../../../components/ui/data/FilterBar.tsx";

export {FilterDropdown} from "../../../components/ui/data/FilterBar.tsx";

/** Filtros de las listas de Finanzas: desplegables y búsqueda, como en Estudiantes. */
export const ListToolbar = ({term, onTerm, placeholder, children}: {
    term: string;
    onTerm: (value: string) => void;
    placeholder: string;
    children?: ReactNode;
}) => (
    <FilterBar>
        {children}
        <SearchInput value={term} placeholder={placeholder} onChange={(event) => onTerm(event.target.value)}/>
    </FilterBar>
);
