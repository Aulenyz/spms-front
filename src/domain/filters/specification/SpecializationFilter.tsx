import {useMemo} from "react";
import {useForm, useWatch} from "react-hook-form";
import {GradeType, GradeTypeLabel} from "../../model/course/Course.ts";
import {FilterBar, FilterDropdown, SearchInput} from "../../../components/ui/data/FilterBar.tsx";
import {useFilterEmitter} from "../../../hooks/useFilterEmitter.ts";
import {SPECIALIZATION_FILTER_DEFAULTS} from "./specializationFilterDefaults.ts";

const statusOptions = [
    {value: "", description: "Todos los estados"},
    {value: "true", description: "Activas"},
    {value: "false", description: "Inactivas"},
];

const typeOptions = [
    {value: "", description: "Todos los tipos"},
    ...Object.values(GradeType).map((type) => ({value: type as string, description: GradeTypeLabel[type]})),
];

export const SpecializationFilter = ({onFilter}: { onFilter: (filters: Record<string, string>) => void }) => {
    const {register, control, setValue} = useForm({
        defaultValues: SPECIALIZATION_FILTER_DEFAULTS,
    });
    const [name, type, active] = useWatch({control, name: ["name", "type", "active"]});

    const filters = useMemo(() => ({name, type, active}), [name, type, active]);
    useFilterEmitter(filters, onFilter);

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
