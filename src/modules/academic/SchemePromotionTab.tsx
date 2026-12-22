import {useFormContext, useWatch} from "react-hook-form";

import {DetailSection} from "../../components/ui/detail/DetailSection.tsx";
import {EducationLevelCode} from "../../domain/model/academic/Academic.ts";
import {EvaluationSchemeFormValues} from "../../schemas/EvaluationSchemeSchema.ts";
import {ConfigField} from "./ConfigField.tsx";
import {HelpText, NumberInput} from "./SchemeUi.tsx";
import {num} from "./schemeFormModel.ts";
import {gradesOf} from "./schemeSections.ts";

export const SchemePromotionTab = ({level}: { level: EducationLevelCode }) => {
    const {register, control, setValue, formState: {errors}} = useFormContext<EvaluationSchemeFormValues>();
    const [noRepeatGrades, failAreasRepeat] = useWatch({control, name: ["noRepeatGrades", "failAreasRepeat"]});

    const toggleNoRepeat = (grade: number) => {
        const next = noRepeatGrades.includes(grade) ? noRepeatGrades.filter((value) => value !== grade) : [...noRepeatGrades, grade].sort((a, b) => a - b);
        setValue("noRepeatGrades", next, {shouldDirty: true, shouldValidate: true});
    };

    return (
        <div className="space-y-4">

            <DetailSection title="Asignaturas reprobadas" description="Qué pasa cuando al terminar el año quedan asignaturas sin aprobar.">
                <div className="max-w-sm">
                    <ConfigField label="Asignaturas reprobadas para repetir el grado" error={errors.failAreasRepeat?.message}
                                 hint={failAreasRepeat == null
                                     ? "Vacío: cualquier asignatura reprobada hace repetir el grado."
                                     : `Con ${failAreasRepeat} o más asignaturas reprobadas repite; con menos (pero al menos una) queda como repitente condicional.`}>
                        <NumberInput step="1" min={1} max={30} {...register("failAreasRepeat", num)}/>
                    </ConfigField>
                </div>
            </DetailSection>

            <DetailSection title="Grados en los que nadie repite" description="En estos grados el estudiante siempre se promueve, aunque tenga asignaturas reprobadas.">
                <fieldset className="border-0 p-0">
                    <legend className="sr-only">Grados sin repitencia</legend>
                    <div className="flex flex-wrap gap-x-5 gap-y-2">
                        {gradesOf(level, noRepeatGrades).map((grade) => (
                            <label key={grade} className="flex items-center gap-2 text-sm" style={{color: "var(--text-primary)"}}>
                                <input type="checkbox" className="h-4 w-4" checked={noRepeatGrades.includes(grade)} onChange={() => toggleNoRepeat(grade)}/>
                                {grade}.º
                            </label>
                        ))}
                    </div>
                    {errors.noRepeatGrades?.message && <p role="alert" className="mt-2 text-xs text-red-600">{errors.noRepeatGrades.message}</p>}
                </fieldset>
                <div className="mt-3"><HelpText>Si no marcas ninguno, todos los grados pueden repetir.</HelpText></div>
            </DetailSection>
        </div>
    );
};
