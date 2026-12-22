import {useFieldArray, useFormContext, useWatch} from "react-hook-form";

import {DetailSection} from "../../components/ui/detail/DetailSection.tsx";
import {FormulaType, FormulaTypeLabel, ScoreRoundingLabel} from "../../domain/model/academic/EvaluationScheme.ts";
import {EvaluationSchemeFormValues, MAX_GROUPS} from "../../schemas/EvaluationSchemeSchema.ts";
import {ConfigField} from "./ConfigField.tsx";
import {ChoiceCard, HelpText, NumberInput, TabIntro} from "./SchemeUi.tsx";
import {applyRounding, formatNumber, groupRanges, num, round2} from "./schemeFormModel.ts";

const FORMULAS: Array<{ value: FormulaType; description: string; example?: string }> = [
    {
        value: "PERIOD_MEAN_COMPETENCY_MEAN",
        description: "Cada competencia promedia sus períodos y la nota del área es el promedio de sus competencias. Todas pesan igual.",
    },
    {
        value: "WEIGHTED_COMPETENCY_GROUPS",
        description: "Las competencias se reúnen en grupos, en orden, y cada grupo vale un porcentaje de la nota final.",
        example: "Ejemplo: las 4 primeras competencias valen 70 % y las 3 últimas valen 30 %.",
    },
    {
        value: "QUALITATIVE",
        description: "No hay nota numérica: se evalúa con niveles descriptivos (logrado, en proceso, iniciado). Es lo habitual en el nivel inicial.",
    },
];

const EXAMPLE_GRADE = 84.567;

export const SchemeGradingTab = () => {
    const {register, control, formState: {errors}} = useFormContext<EvaluationSchemeFormValues>();
    const groups = useFieldArray({control, name: "groupWeights"});
    const [formulaType, rounding, roundingDecimals, groupWeights] =
        useWatch({control, name: ["formulaType", "rounding", "roundingDecimals", "groupWeights"]});

    const qualitative = formulaType === "QUALITATIVE";
    const grouped = formulaType === "WEIGHTED_COMPETENCY_GROUPS";
    const groupTotal = round2((groupWeights ?? []).reduce((sum, group) => sum + (Number(group?.weight) || 0), 0));
    const groupsOk = groupTotal === 100;
    const ranges = groupRanges(groupWeights ?? []);
    const competenciesTotal = ranges.reduce((sum, range) => sum + range.count, 0);
    const exampleResult = applyRounding(EXAMPLE_GRADE, rounding, roundingDecimals ?? 0);

    return (
        <div className="space-y-4">
            <TabIntro icon="fa-calculator" title="¿Cómo se calcula la nota final?">
                Aquí defines la fórmula, la escala de notas, desde qué nota se aprueba y cómo se redondea.
            </TabIntro>

            <DetailSection title="Fórmula de la nota final" description="Elige cómo se obtiene la nota final de cada área.">
                <div role="radiogroup" aria-label="Fórmula de la nota final" className="grid grid-cols-1 gap-3 lg:grid-cols-3">
                    {FORMULAS.map((formula) => (
                        <ChoiceCard key={formula.value} value={formula.value} selected={formulaType === formula.value}
                                    title={FormulaTypeLabel[formula.value]} description={formula.description} example={formula.example}
                                    {...register("formulaType")}/>
                    ))}
                </div>
                {errors.formulaType?.message && <p role="alert" className="mt-2 text-xs text-red-600">{errors.formulaType.message}</p>}
            </DetailSection>

            {!qualitative && (
                <DetailSection title="Escala y nota para aprobar" description="El rango de notas posibles y la nota desde la que se aprueba.">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <ConfigField label="Nota más baja" required error={errors.scaleMin?.message} hint="Por ejemplo, 0.">
                            <NumberInput step="0.01" min={0} {...register("scaleMin", num)}/>
                        </ConfigField>
                        <ConfigField label="Nota más alta" required error={errors.scaleMax?.message} hint="Por ejemplo, 100.">
                            <NumberInput step="0.01" min={0} {...register("scaleMax", num)}/>
                        </ConfigField>
                        <ConfigField label="Nota mínima para aprobar" required error={errors.minPassing?.message}
                                     hint="Con esta nota o más, el estudiante aprueba.">
                            <NumberInput step="0.01" min={0} {...register("minPassing", num)}/>
                        </ConfigField>
                    </div>
                </DetailSection>
            )}

            {grouped && (
                <DetailSection title="Peso de cada grupo de competencias"
                               description="Los grupos se forman en orden: el primero toma las primeras competencias, el segundo las siguientes, y así. Los pesos deben sumar 100."
                               actions={
                                   <span aria-live="polite" className={`billing-pill ${groupsOk ? "billing-pill-success" : "billing-pill-warning"}`}>
                                       Suma: {formatNumber(groupTotal)} de 100
                                   </span>
                               }>
                    <div className="space-y-3">
                        {groups.fields.length === 0 && <HelpText>Aún no hay grupos. Agrega el primero.</HelpText>}
                        {groups.fields.map((field, index) => {
                            const range = ranges[index];
                            return (
                                <div key={field.id} className="grid grid-cols-[1fr_1fr_auto] items-start gap-3">
                                    <ConfigField label={`Grupo ${index + 1}: cantidad de competencias`}
                                                 error={errors.groupWeights?.[index]?.competencies?.message}
                                                 hint={range?.count > 0 ? (range.count === 1 ? `Competencia ${range.from}` : `Competencias ${range.from} a ${range.to}`) : undefined}>
                                        <NumberInput step="1" min={1} {...register(`groupWeights.${index}.competencies`, num)}/>
                                    </ConfigField>
                                    <ConfigField label={`Grupo ${index + 1}: peso (%)`} error={errors.groupWeights?.[index]?.weight?.message}>
                                        <NumberInput step="0.01" min={0} max={100} {...register(`groupWeights.${index}.weight`, num)}/>
                                    </ConfigField>
                                    <button type="button" className="btn btn-sm btn-square mt-5" aria-label={`Quitar grupo ${index + 1}`}
                                            title="Quitar grupo" onClick={() => groups.remove(index)}>
                                        <i className="fa fa-trash" aria-hidden="true"/>
                                    </button>
                                </div>
                            );
                        })}
                        {errors.groupWeights?.message && (
                            <p role="alert" className="text-xs text-red-600"><i className="fa fa-warning mr-1" aria-hidden="true"/>{errors.groupWeights.message}</p>
                        )}
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <button type="button" className="btn btn-sm" disabled={groups.fields.length >= MAX_GROUPS}
                                    onClick={() => groups.append({competencies: 1, weight: 0})}>
                                <i className="fa fa-plus me-2" aria-hidden="true"/>Agregar grupo
                            </button>
                            {competenciesTotal > 0 && (
                                <HelpText>
                                    Total: {competenciesTotal} {competenciesTotal === 1 ? "competencia" : "competencias"}. Las áreas con otra cantidad de
                                    competencias no podrán calcularse (una sola competencia se calcula directamente).
                                </HelpText>
                            )}
                        </div>
                    </div>
                </DetailSection>
            )}

            <DetailSection title="Redondeo" description="Cómo se ajusta la nota final cuando tiene más decimales de los que se muestran.">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <ConfigField label="Tipo de redondeo" required error={errors.rounding?.message}>
                        <select className="select select-sm w-full" {...register("rounding")}>
                            {Object.entries(ScoreRoundingLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                        </select>
                    </ConfigField>
                    <ConfigField label="Decimales" error={errors.roundingDecimals?.message}
                                 hint={rounding === "NONE" ? "Sin redondeo, la nota conserva cuatro decimales." : undefined}>
                        <select className="select select-sm w-full" disabled={rounding === "NONE"} {...register("roundingDecimals", num)}>
                            <option value={0}>0 (nota entera)</option>
                            <option value={1}>1 decimal</option>
                            <option value={2}>2 decimales</option>
                        </select>
                    </ConfigField>
                </div>
                <p className="mt-3 text-sm" style={{color: "var(--text-secondary)"}} aria-live="polite">
                    <i className="fa fa-lightbulb me-2" aria-hidden="true" style={{color: "var(--text-tertiary)"}}/>
                    Una nota de <strong>{formatNumber(EXAMPLE_GRADE, 3)}</strong> queda como <strong>{formatNumber(exampleResult, 4)}</strong>.
                </p>
            </DetailSection>
        </div>
    );
};
