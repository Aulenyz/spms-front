import {useMemo} from "react";
import {useForm, useWatch} from "react-hook-form";
import {FilterBar, FilterDropdown, SearchInput} from "../../../components/ui/data/FilterBar.tsx";
import {useFilterEmitter} from "../../../hooks/useFilterEmitter.ts";

const searchOptions: { value: "name" | "document"; description: string }[] = [
    {description: "Nombre", value: "name"},
    {description: "Documento", value: "document"},
];

const statusOptions: { value: string; description: string }[] = [
    {description: "Todos los estados", value: ""},
    {description: "Activas", value: "true"},
    {description: "Inactivas", value: "false"},
];

type OrganizationFilterValues = {active: string; searchBy: "name" | "document"; criteria: string};

export const OrganizationFilter = ({onFilter}: {onFilter: (filters: Record<string, string>) => void}) => {
    const {register, control, setValue} = useForm<OrganizationFilterValues>({defaultValues: {active: "", searchBy: "name", criteria: ""}});
    const [active, searchBy, criteria] = useWatch({control, name: ["active", "searchBy", "criteria"]});

    const filters = useMemo(() => {
        const value: Record<string, string> = {};
        if (active) value.active = active;
        if (criteria?.trim()) value[searchBy] = criteria.trim();
        return value;
    }, [active, searchBy, criteria]);

    useFilterEmitter(filters, onFilter);

    return (
        <FilterBar>
            <FilterDropdown text="Estado" value={active} options={statusOptions}
                            onChange={(value) => setValue("active", value)}/>
            <FilterDropdown text="Buscar por" value={searchBy} options={searchOptions}
                            onChange={(value) => setValue("searchBy", value || "name")}/>
            <SearchInput placeholder={searchBy === "name" ? "Escribe el nombre" : "Escribe el documento"}
                         {...register("criteria")}/>
        </FilterBar>
    );
};
