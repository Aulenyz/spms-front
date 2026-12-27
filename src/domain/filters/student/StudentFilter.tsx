import {useForm, useWatch} from "react-hook-form";
import {useEffect, useMemo, useRef} from "react";
import {StudentStatus} from "../../student/Student.ts";
import {UseForm} from "../../types/steoreotype.ts";
import {FilterBar, FilterDropdown, SearchInput} from "../../../components/ui/data/FilterBar.tsx";
import {useFilterEmitter} from "../../../hooks/useFilterEmitter.ts";

const placeholders: Record<string, string> = {
    firstname: 'Escribe el nombre',
    lastname: 'Escribe el apellido',
    document: 'Escribe la matrícula',
}

const useStatusFilter: { value: StudentStatus; description: string }[] = [
    {
        description: 'Activo',
        value: StudentStatus.ACTIVE
    },
    {
        description: 'Inactivo',
        value: StudentStatus.INACTIVE
    },
    {
        description: 'Graduado',
        value: StudentStatus.GRADUATED
    },
    {
        description: 'Retirado',
        value: StudentStatus.WITHDRAWN
    },
];

const SearchByOptions: { value: string; description: string }[] = [
    {
        description: 'Nombre/s',
        value: 'firstname'
    },
    {
        description: 'Apellido/s',
        value: 'lastname'
    },
    {
        description: 'Matrícula',
        value: 'document'
    }
];

export type StudentFilterFormValue = {
    status: StudentStatus;
    searchBy: string;
    criteria: string;
}

export const StudentFilter = (props: { onFilter: (value: Record<string, string>) => void }) => {

    const {register, control, setValue}: UseForm<StudentFilterFormValue> = useForm<StudentFilterFormValue>({
        defaultValues: {
            status: StudentStatus.ACTIVE,
            searchBy: 'document'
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
        const value: Record<string, string> = {status};
        // Criterio vacío no se envía: equivale al filtro inicial de la página.
        if (criteria) value[searchBy] = criteria;
        return value;
    }, [status, searchBy, criteria]);

    useFilterEmitter(filters, props.onFilter);

    return (
        <FilterBar>
            <FilterDropdown text="Estado" value={status} options={useStatusFilter}
                            onChange={(value) => setValue("status", value)}/>
            <FilterDropdown text="Buscar por" value={searchBy} options={SearchByOptions}
                            onChange={(value) => setValue("searchBy", value || "document")}/>
            <SearchInput placeholder={placeholders[searchBy]} {...register('criteria')}/>
        </FilterBar>
    );
};
