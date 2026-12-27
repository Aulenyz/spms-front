import {useForm, useWatch} from "react-hook-form";
import {useEffect, useId, useMemo, useState} from "react";
import {useQuery} from "@tanstack/react-query";
import {FilterBar, FilterDropdown, SearchInput} from "../../../components/ui/data/FilterBar.tsx";
import {PeriodSelect} from "../../../components/io/input/business/PeriodSelect.tsx";
import {SpecializationService} from "../../../services/specialization/SpecializationService.ts";
import {Page, Pagination} from "../Page.ts";
import {Specialization} from "../../model/course/Course.ts";
import {Optional, PlainValue, SelectOption} from "../../types/steoreotype.ts";
import {SearchSelect} from "../../../components/io/input/SearchSelect.tsx";
import {queryKeys} from "../../../app/query/queryKeys.ts";
import {useFilterEmitter} from "../../../hooks/useFilterEmitter.ts";

const specializationService = SpecializationService.instance;

const toOption = (s: Specialization): SelectOption => ({value: s.id, description: s.name});

export type CourseFilterValues = {
    periodId: string | number;
    active: boolean;
    specializationId: string;
    name: string;
};

export const CourseFilter = ({onFilter, selectedPeriodId}: {
    onFilter: (filters: CourseFilterValues) => void;
    selectedPeriodId: string | number | null;
}) => {
    const {control, register, setValue} = useForm<CourseFilterValues>({
        defaultValues: {
            periodId: selectedPeriodId || "",
            active: true,
            specializationId: "",
            name: "",
        },
    });

    const specializationFieldId = useId();
    const [specializationTerm, setSpecializationTerm] = useState("");
    const {data: specializationPage} = useQuery({
        queryKey: [...queryKeys.specializations.all, "search", specializationTerm],
        queryFn: ({signal}) => specializationService.withSignal(signal).search(specializationTerm, Pagination.of(0, 20)),
        meta: {silent: true},
    });
    const specializations: SelectOption[] = useMemo(() => [
        {value: "", description: "Todas las áreas"},
        ...((specializationPage as Page<Specialization> | undefined)?.content ?? []).map(toOption),
    ], [specializationPage]);

    useEffect(() => {
        if (selectedPeriodId !== null) setValue("periodId", selectedPeriodId);
    }, [selectedPeriodId, setValue]);

    const [periodId, active, specializationId, name] = useWatch({control, name: ["periodId", "active", "specializationId", "name"]});

    const filters = useMemo(() => ({periodId, active, specializationId, name}), [periodId, active, specializationId, name]);
    useFilterEmitter(filters, onFilter);

    return (
        <FilterBar>
            <div className="w-full sm:w-[240px]">
                <PeriodSelect id={selectedPeriodId || ""} name="periodId" control={control}
                              text="Selecciona el año escolar" className="w-full"/>
            </div>

            <FilterDropdown text="Estado" value={active ? "true" : "false"}
                            options={[
                                {value: "true", description: "Activos"},
                                {value: "false", description: "Inactivos"},
                            ]}
                            onChange={(value) => setValue("active", (value || "true") === "true")}/>

            <div className="w-full sm:w-[200px]">
                <label htmlFor={specializationFieldId} className="sr-only">Área especializada</label>
                <SearchSelect
                    id={specializationFieldId}
                    text="Todas las áreas"
                    hasError={false}
                    value={specializationId}
                    onSearch={setSpecializationTerm}
                    onSelect={(value: Optional<PlainValue>) => setValue("specializationId", String(value ?? ""))}
                    className="w-full"
                    options={specializations}
                    portal
                />
            </div>

            <SearchInput placeholder="Buscar por nombre" {...register("name")}/>
        </FilterBar>
    );
};
