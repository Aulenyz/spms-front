import {useForm, useWatch} from "react-hook-form";
import {useEffect, useMemo, useRef} from "react";
import {useFilterEmitter} from "../../../hooks/useFilterEmitter.ts";
import {UserStatus} from "../../model/user/user.ts";
import {FilterBar, FilterDropdown, SearchInput} from "../../../components/ui/data/FilterBar.tsx";

const placeholders: Record<string, string> = {
    name: 'Escribe el nombre',
    document: 'Escribe el documento',
}

const statusOptions: { value: UserStatus | ""; description: string }[] = [
    {description: 'Todos los estados', value: ''},
    {description: 'Activo', value: UserStatus.ACTIVE},
    {description: 'Inactivo', value: UserStatus.INACTIVE},
    {description: 'Cancelado', value: UserStatus.CANCELLED},
];

const searchByOptions: { value: string; description: string }[] = [
    {description: 'Nombre', value: 'name'},
    {description: 'Documento', value: 'document'},
];

export type UserFilterFormValue = {
    status: UserStatus | "";
    searchBy: string;
    criteria: string;
}

export const UserFilter = (props: { onFilter: (value: Record<string, string>) => void }) => {

    const {register, control, setValue} = useForm<UserFilterFormValue>({
        defaultValues: {
            status: UserStatus.ACTIVE,
            searchBy: 'name'
        },
        reValidateMode: 'onChange'
    });

    const [status, searchBy, criteria] = useWatch({control, name: ['status', 'searchBy', 'criteria']});

    // Al cambiar estado o campo de búsqueda se limpia el criterio (no en el montaje).
    const mounted = useRef(false);
    useEffect(() => {
        if (!mounted.current) {
            mounted.current = true;
            return;
        }
        setValue('criteria', '');
    }, [status, searchBy, setValue]);

    const filters = useMemo(() => {
        const value: Record<string, string> = {};
        if (status) value.status = status;
        // Criterio vacío no se envía: equivale al filtro inicial de la página.
        if (criteria) value[searchBy] = criteria;
        return value;
    }, [status, searchBy, criteria]);

    useFilterEmitter(filters, props.onFilter);

    return (
        <FilterBar>
            <FilterDropdown text="Estado" value={status} options={statusOptions}
                            onChange={(value) => setValue("status", value)}/>
            <FilterDropdown text="Buscar por" value={searchBy} options={searchByOptions}
                            onChange={(value) => setValue("searchBy", value || "name")}/>
            <SearchInput placeholder={placeholders[searchBy]} {...register('criteria')}/>
        </FilterBar>
    );
};
