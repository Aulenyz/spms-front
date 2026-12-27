import {useMemo} from "react";
import {useForm, useWatch} from "react-hook-form";
import {useFilterEmitter} from "../../../hooks/useFilterEmitter.ts";
import {FilterBar, FilterDropdown, SearchInput} from "../../../components/ui/data/FilterBar.tsx";

type ProductCategoryFilterValues = {
    term: string;
    active: "" | "true" | "false";
};

const activeOptions: {value: ProductCategoryFilterValues["active"]; description: string}[] = [
    {value: "", description: "Todos los estados"},
    {value: "true", description: "Activas"},
    {value: "false", description: "Inactivas"},
];

export const ProductCategoryFilter = ({onFilter}: {onFilter: (filters: Record<string, string>) => void}) => {
    const {register, setValue, control} = useForm<ProductCategoryFilterValues>({
        defaultValues: {
            term: "",
            active: "true",
        },
    });

    const [term, active] = useWatch({control, name: ["term", "active"]});

    const filters = useMemo(() => ({term, active}), [term, active]);
    useFilterEmitter(filters, onFilter);

    return (
        <FilterBar>
            <FilterDropdown text="Estado" value={active} options={activeOptions} wide portal
                            onChange={(value) => setValue("active", value)}/>
            <SearchInput placeholder="Nombre o código" {...register("term")}/>
        </FilterBar>
    );
};
