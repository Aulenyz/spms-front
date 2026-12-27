import {useMemo} from "react";
import {useForm, useWatch} from "react-hook-form";
import {useFilterEmitter} from "../../../hooks/useFilterEmitter.ts";
import {FilterBar, SearchInput} from "../../../components/ui/data/FilterBar.tsx";

type RoleFilterFormValue = {
    name: string;
}

/** Buscador por nombre de las listas de roles y permisos. */
export const RoleFilter = (props: { onFilter: (value: Record<string, string>) => void }) => {
    const {register, control} = useForm<RoleFilterFormValue>({defaultValues: {name: ""}});
    const name = useWatch({control, name: "name"});

    const filters = useMemo(() => {
        const value: Record<string, string> = {};
        if (name) value.name = name;
        return value;
    }, [name]);

    useFilterEmitter(filters, props.onFilter);

    return (
        <FilterBar>
            <SearchInput placeholder="Buscar por nombre" {...register("name")}/>
        </FilterBar>
    );
};
