import {useEffect, useMemo, useRef} from "react";
import {useForm, useWatch} from "react-hook-form";
import {useFilterEmitter} from "../../../hooks/useFilterEmitter.ts";
import {UseForm} from "../../types/steoreotype";
import {FilterBar, FilterDropdown, SearchInput} from "../../../components/ui/data/FilterBar.tsx";

export type GuardianFilterFormValue = {
    searchBy: "document" | "firstname" | "lastname";
    criteria: string;
};

const placeholders: Record<GuardianFilterFormValue["searchBy"], string> = {
    document: "Escribe la cédula",
    firstname: "Escribe el nombre",
    lastname: "Escribe el apellido",
};

const searchByOptions: { value: GuardianFilterFormValue["searchBy"]; description: string }[] = [
    {value: "document", description: "Cédula"},
    {value: "firstname", description: "Nombre"},
    {value: "lastname", description: "Apellido"},
];

export const GuardianFilter = ({onFilter}: { onFilter: (value: Record<string, string>) => void }) => {
    const {register, control, setValue}: UseForm<GuardianFilterFormValue> = useForm<GuardianFilterFormValue>({
        defaultValues: {
            searchBy: "document",
            criteria: "",
        },
        reValidateMode: "onChange",
    });

    const [searchBy, criteria] = useWatch({control, name: ["searchBy", "criteria"]});

    const filters = useMemo(
        () => (criteria?.trim() ? {[searchBy]: criteria} : {}) as Record<string, string>,
        [searchBy, criteria],
    );
    useFilterEmitter(filters, onFilter);

    // Al cambiar el campo de búsqueda se limpia el criterio (no en el montaje).
    const mounted = useRef(false);
    useEffect(() => {
        if (!mounted.current) {
            mounted.current = true;
            return;
        }
        setValue("criteria", "");
    }, [searchBy, setValue]);

    return (
        <FilterBar>
            <FilterDropdown text="Buscar por" value={searchBy} options={searchByOptions}
                            onChange={(value) => setValue("searchBy", value || "document")}/>
            <SearchInput placeholder={placeholders[searchBy]} {...register("criteria")}/>
        </FilterBar>
    );
};
