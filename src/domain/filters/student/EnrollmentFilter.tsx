import {useForm, useWatch} from "react-hook-form";
import {useEffect, useMemo} from "react";
import {useFilterEmitter} from "../../../hooks/useFilterEmitter.ts";
import {PlainValue} from "../../types/steoreotype.ts";
import {EnrollmentStatus, EnrollmentStatusLabel} from "../../student/Enrollment.ts";
import {PeriodSelect} from "../../../components/io/input/business/PeriodSelect.tsx";
import {FilterBar, FilterDropdown} from "../../../components/ui/data/FilterBar.tsx";

export type EnrollmentFilterFormValues = {
    periodId?: string | number;
    status: string;
};

const statusOptions = [EnrollmentStatus.ENROLLED, EnrollmentStatus.PENDING, EnrollmentStatus.WITHDRAWN]
    .map((value) => ({value: value as string, description: EnrollmentStatusLabel[value]}));

export const EnrollmentFilter = (props: { onFilter: (value: Record<string, PlainValue>) => void, selectedPeriodId: string | number, initialStatus?: string }) => {
    const {control, setValue} = useForm<EnrollmentFilterFormValues>({
        defaultValues: {
            periodId: props.selectedPeriodId || "",
            // El mismo estado con el que la página hace la primera consulta.
            status: props.initialStatus ?? EnrollmentStatus.ENROLLED,
        },
        reValidateMode: "onChange",
    });

    const [periodId, status] = useWatch({control, name: ["periodId", "status"]});

    useEffect(() => {
        setValue("periodId", props.selectedPeriodId);
    }, [props.selectedPeriodId, setValue]);

    const filters = useMemo(() => {
        const value: Record<string, PlainValue> = {};
        if (periodId) value.periodId = periodId;
        if (status) value.status = status;
        return value;
    }, [periodId, status]);

    useFilterEmitter(filters, props.onFilter);

    return (
        <FilterBar>
            <div className="w-full sm:w-[240px]">
                <PeriodSelect id={props.selectedPeriodId} name="periodId" control={control}
                              text="Selecciona el año escolar" className="w-full"/>
            </div>
            <FilterDropdown text="Estado" value={status} options={statusOptions}
                            onChange={(value) => setValue("status", value || EnrollmentStatus.ENROLLED)}/>
        </FilterBar>
    );
};
