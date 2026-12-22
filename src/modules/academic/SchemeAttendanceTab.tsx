import {useFormContext} from "react-hook-form";

import {DetailSection} from "../../components/ui/detail/DetailSection.tsx";
import {EvaluationSchemeFormValues} from "../../schemas/EvaluationSchemeSchema.ts";
import {ConfigField} from "./ConfigField.tsx";
import {HelpText, NumberInput, TabIntro} from "./SchemeUi.tsx";
import {num} from "./schemeFormModel.ts";

export const SchemeAttendanceTab = () => {
    const {register, formState: {errors}} = useFormContext<EvaluationSchemeFormValues>();
    return (
        <div className="space-y-4">
            <TabIntro icon="fa-calendar-check" title="¿Cuánta asistencia se exige?">
                Define el porcentaje mínimo de asistencia y cómo se cuentan las tardanzas. Con menos asistencia, el estudiante aparece en riesgo.
            </TabIntro>
            <DetailSection title="Reglas de asistencia">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <ConfigField label="Asistencia mínima (%)" error={errors.minAttendancePct?.message}
                                 hint="Por ejemplo, 80 significa que el estudiante debe asistir al menos al 80 % de las clases.">
                        <NumberInput step="0.01" min={0} max={100} {...register("minAttendancePct", num)}/>
                    </ConfigField>
                    <ConfigField label="Tardanzas que cuentan como una ausencia" error={errors.tardiesPerAbsence?.message}
                                 hint="Por ejemplo, 3 significa que cada 3 tardanzas se cuenta 1 ausencia.">
                        <NumberInput step="1" min={1} max={20} {...register("tardiesPerAbsence", num)}/>
                    </ConfigField>
                </div>
                <div className="mt-3">
                    <HelpText>Si dejas un valor vacío se usa la regla general del sistema: 80 % de asistencia y 3 tardanzas por ausencia.</HelpText>
                </div>
            </DetailSection>
        </div>
    );
};
