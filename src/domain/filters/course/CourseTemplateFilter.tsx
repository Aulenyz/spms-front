import {useEffect, useMemo, useRef} from "react";
import {useForm, useWatch} from "react-hook-form";
import {GradeType, GradeTypeLabel} from "../../model/course/Course.ts";
import {FilterBar, FilterDropdown, SearchInput} from "../../../components/ui/data/FilterBar.tsx";
import {useFilterEmitter} from "../../../hooks/useFilterEmitter.ts";

export type CourseTemplateFilterFormValue = {
    type: GradeType | "";
    active: "" | "true" | "false";
    name: string;
}

const statusOptions: { value: CourseTemplateFilterFormValue["active"]; description: string }[] = [
    {value: "", description: "Todos los estados"},
    {value: "true", description: "Activos"},
    {value: "false", description: "Inactivos"},
];

const typeOptions: { value: CourseTemplateFilterFormValue["type"]; description: string }[] = [
    {value: "", description: "Todos los tipos"},
    ...Object.values(GradeType).map((type) => ({value: type, description: GradeTypeLabel[type]})),
];

export const CourseTemplateFilter = (props: { onFilter: (value: Record<string, string>) => void }) => {
    const {register, control, setValue} = useForm<CourseTemplateFilterFormValue>({
        defaultValues: {type: "", active: "true", name: ""},
    });
    const [type, active, name] = useWatch({control, name: ["type", "active", "name"]});

    // Al cambiar el tipo se limpia la búsqueda (no en el montaje).
    const mounted = useRef(false);
    useEffect(() => {
        if (!mounted.current) {
            mounted.current = true;
            return;
        }
        setValue("name", "");
    }, [type, setValue]);

    // Valor inicial = filtros iniciales de la página ({name: "", type: "", active: "true"}).
    const filters = useMemo(() => ({type, active, name}), [type, active, name]);

    useFilterEmitter(filters, props.onFilter);

    return (
        <FilterBar>
            <FilterDropdown text="Estado" value={active} options={statusOptions}
                            onChange={(value) => setValue("active", value)}/>
            <FilterDropdown text="Tipo" value={type} options={typeOptions}
                            onChange={(value) => setValue("type", value)}/>
            <SearchInput placeholder="Buscar por nombre" {...register("name")}/>
        </FilterBar>
    );
};
