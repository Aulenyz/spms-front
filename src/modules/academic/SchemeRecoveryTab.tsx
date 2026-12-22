import {useEffect, useState} from "react";
import {useFormContext, useWatch} from "react-hook-form";

import {Badge} from "../../components/ui/Badge.tsx";
import {DetailSection} from "../../components/ui/detail/DetailSection.tsx";
import {RecoveryMode, RecoveryModeLabel} from "../../domain/model/academic/EvaluationScheme.ts";
import {EvaluationSchemeFormValues} from "../../schemas/EvaluationSchemeSchema.ts";
import {ConfigField} from "./ConfigField.tsx";
import {ChoiceCard, HelpText, NumberInput} from "./SchemeUi.tsx";
import {formatNumber, num, round2} from "./schemeFormModel.ts";

type SecondChanceProps = {
    title: string;
    description: string;
    gradeName: "completivaGradeWeight" | "extraGradeWeight";
    examName: "completivaExamWeight" | "extraExamWeight";
    defaults: [number, number];
};

/** Evaluación de segunda oportunidad: se activa o no, y el peso del examen es lo que falta para 100. */
const SecondChance = ({title, description, gradeName, examName, defaults}: SecondChanceProps) => {
    const {register, control, setValue, formState: {errors}} = useFormContext<EvaluationSchemeFormValues>();
    const [grade, exam] = useWatch({control, name: [gradeName, examName]});
    const applies = grade != null || exam != null;
    const [open, setOpen] = useState(applies);
    // Al descartar cambios los valores vuelven a cambiar desde fuera.
    useEffect(() => {
        if (applies) setOpen(true);
    }, [applies]);

    const toggle = (checked: boolean) => {
        setOpen(checked);
        setValue(gradeName, checked ? defaults[0] : null, {shouldDirty: true, shouldValidate: true});
        setValue(examName, checked ? defaults[1] : null, {shouldDirty: true, shouldValidate: true});
    };
    const error = errors[gradeName]?.message ?? errors[examName]?.message;

    return (
        <DetailSection title={title} description={description}
                       actions={<Badge tone={applies ? "success" : "neutral"} dot>{applies ? "Se aplica" : "No se aplica"}</Badge>}>
            <label className="flex items-center gap-2 text-sm" style={{color: "var(--text-primary)"}}>
                <input type="checkbox" className="h-4 w-4" checked={open} onChange={(event) => toggle(event.target.checked)}/>
                Este nivel tiene {title.toLowerCase()}
            </label>
            {open && (
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <ConfigField label="Peso de la nota final del año (%)" error={error}
                                 hint="El resto, hasta 100, corresponde al examen.">
                        <NumberInput step="0.01" min={0} max={100}
                                     {...register(gradeName, {
                                         ...num,
                                         onChange: (event: { target: { value: string } }) => {
                                             const value = event.target.value;
                                             setValue(examName, value === "" ? null : round2(100 - Number(value)), {shouldDirty: true});
                                         },
                                     })}/>
                    </ConfigField>
                    <div>
                        <p className="mb-1 text-xs font-semibold" style={{color: "var(--text-secondary)"}}>Peso del examen (%)</p>
                        <p className="flex h-8 items-center text-sm" style={{color: "var(--text-primary)"}}>{formatNumber(exam)}</p>
                    </div>
                    <div className="sm:col-span-2"><HelpText>Si dejas el peso vacío, {title.toLowerCase()} no se aplica.</HelpText></div>
                </div>
            )}
        </DetailSection>
    );
};

export const SchemeRecoveryTab = ({showSecondChances}: { showSecondChances: boolean }) => {
    const {register, control, formState: {errors}} = useFormContext<EvaluationSchemeFormValues>();
    const [formulaType, recoveryMode, scaleMax] = useWatch({control, name: ["formulaType", "recoveryMode", "scaleMax"]});
    const max = scaleMax ?? 100;

    const modes: Array<{ value: RecoveryMode; description: string; example?: string }> = [
        {
            value: "REPLACE",
            description: "La nota de la recuperación pasa a ser la nota del período.",
            example: formulaType === "QUALITATIVE" ? undefined : "Ejemplo: período 55, recuperación 70 → el período cuenta 70.",
        },
        {
            value: "ADD",
            description: "La nota de la recuperación se suma a la del período, sin pasar del máximo de la escala.",
            example: formulaType === "QUALITATIVE" ? undefined : `Ejemplo: período 55 + recuperación 70 = 125 → el período cuenta ${formatNumber(max)}.`,
        },
    ];

    return (
        <div className="space-y-4">
            <DetailSection title="Recuperación de un período" description="Cómo se usa la nota cuando un estudiante recupera un período.">
                <div role="radiogroup" aria-label="Modo de recuperación" className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {modes.map((mode) => (
                        <ChoiceCard key={mode.value} value={mode.value} selected={recoveryMode === mode.value}
                                    title={RecoveryModeLabel[mode.value]} description={mode.description} example={mode.example}
                                    {...register("recoveryMode")}/>
                    ))}
                </div>
                {errors.recoveryMode?.message && <p role="alert" className="mt-2 text-xs text-red-600">{errors.recoveryMode.message}</p>}
            </DetailSection>

            {showSecondChances ? (
                <>
                    <SecondChance title="Completiva" gradeName="completivaGradeWeight" examName="completivaExamWeight" defaults={[50, 50]}
                                  description="Segunda oportunidad cuando la nota final del año no alcanza el mínimo. Su nota combina la nota final del año y un examen."/>
                    <SecondChance title="Extraordinaria" gradeName="extraGradeWeight" examName="extraExamWeight" defaults={[30, 70]}
                                  description="Última oportunidad si no se aprueba la completiva. Su nota combina la nota final del año y un examen."/>
                </>
            ) : (
                <HelpText>En este nivel no se usan la completiva ni la evaluación extraordinaria.</HelpText>
            )}
        </div>
    );
};
