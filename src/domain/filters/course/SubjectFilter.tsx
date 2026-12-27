import {useMemo} from "react";
import {useForm, useWatch} from "react-hook-form";
import {FilterBar, FilterDropdown, SearchInput} from "../../../components/ui/data/FilterBar.tsx";
import {useFilterEmitter} from "../../../hooks/useFilterEmitter.ts";

type FormValues = {
    term: string;
    active: "" | "true" | "false";
};

const statusOptions: { value: FormValues["active"]; description: string }[] = [
    {value: "", description: "Todos los estados"},
    {value: "true", description: "Activas"},
    {value: "false", description: "Inactivas"},
];

export const SubjectFilter = ({onFilter}: { onFilter: (value: Record<string, string>) => void }) => {
    const {register, control, setValue} = useForm<FormValues>({
        defaultValues: {term: "", active: "true"},
    });
    const [term, active] = useWatch({control, name: ["term", "active"]});

    const filters = useMemo(() => ({term, active}), [term, active]);
    useFilterEmitter(filters, onFilter);

    return (
        <FilterBar>
            <FilterDropdown text="Estado" value={active} options={statusOptions}
                            onChange={(value) => setValue("active", value)}/>
            <SearchInput placeholder="Nombre o código" {...register("term")}/>
        </FilterBar>
    );
};
