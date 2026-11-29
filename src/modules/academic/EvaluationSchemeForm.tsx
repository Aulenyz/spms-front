import {useState} from "react";
import {useFieldArray, useForm, useWatch} from "react-hook-form";
import {yupResolver} from "@hookform/resolvers/yup";
import {useQueryClient} from "@tanstack/react-query";
import {toast} from "react-toastify";

import {SurfaceCard} from "../../components/ui/surfaces/SurfaceCard.tsx";
import {
    EvaluationScheme,
    EvaluationSchemeRequest,
    FormulaTypeLabel,
    RecoveryModeLabel,
    ScoreRoundingLabel,
} from "../../domain/model/academic/EvaluationScheme.ts";
import {EvaluationSchemeService} from "../../services/academic/EvaluationSchemeService.ts";
import {
    evaluationSchemeSchema,
    EvaluationSchemeFormValues,
    MAX_GRADE_ORDINAL,
    MAX_GROUPS,
} from "../../schemas/EvaluationSchemeSchema.ts";
import {apiErrorMessage} from "../../utils/apiError.ts";
import {ConfigField, ErrorNotice} from "./ConfigField.tsx";
import {EVALUATION_SCHEMES_KEY, ORDINANCE} from "./evaluationSchemeConstants.ts";


const service = EvaluationSchemeService.instance;
const GRADE_ORDINALS = Array.from({length: MAX_GRADE_ORDINAL}, (_, index) => index + 1);

const toFormValues = (scheme: EvaluationScheme): EvaluationSchemeFormValues => ({
    formulaType: scheme.formulaType,
    scaleMin: scheme.scaleMin ?? null,
    scaleMax: scheme.scaleMax ?? null,
    minPassing: scheme.minPassing ?? null,
    rounding: scheme.rounding ?? "HALF_UP",
    roundingDecimals: scheme.roundingDecimals ?? 0,
    groupWeights: (scheme.groupWeights ?? []).map((group) => ({competencies: group.competencies, weight: group.weight})),
    recoveryMode: scheme.recoveryMode ?? "REPLACE",
    completivaGradeWeight: scheme.completivaGradeWeight ?? null,
    completivaExamWeight: scheme.completivaExamWeight ?? null,
    extraGradeWeight: scheme.extraGradeWeight ?? null,
    extraExamWeight: scheme.extraExamWeight ?? null,
    minAttendancePct: scheme.minAttendancePct ?? null,
    tardiesPerAbsence: scheme.tardiesPerAbsence ?? null,
    failAreasRepeat: scheme.failAreasRepeat ?? null,
    noRepeatGrades: [...(scheme.noRepeatGrades ?? [])].sort((a, b) => a - b),
    validated: Boolean(scheme.validated),
});

/** Lo que el esquema cualitativo o por media no usa se envía vacío para que la API no lo rechace. */
const toRequest = (values: EvaluationSchemeFormValues): EvaluationSchemeRequest => {
    const qualitative = values.formulaType === "QUALITATIVE";
    const grouped = values.formulaType === "WEIGHTED_COMPETENCY_GROUPS";
    return {
        formulaType: values.formulaType,
        scaleMin: qualitative ? null : values.scaleMin,
        scaleMax: qualitative ? null : values.scaleMax,
        minPassing: qualitative ? null : values.minPassing,
        rounding: values.rounding,
        roundingDecimals: values.rounding === "NONE" ? 0 : values.roundingDecimals ?? 0,
        groupWeights: grouped ? values.groupWeights.map((group) => ({competencies: group.competencies ?? 0, weight: group.weight ?? 0})) : [],
        recoveryMode: values.recoveryMode,
        completivaGradeWeight: values.completivaGradeWeight,
        completivaExamWeight: values.completivaExamWeight,
        extraGradeWeight: values.extraGradeWeight,
        extraExamWeight: values.extraExamWeight,
        minAttendancePct: values.minAttendancePct,
        tardiesPerAbsence: values.tardiesPerAbsence,
        failAreasRepeat: values.failAreasRepeat,
        noRepeatGrades: values.noRepeatGrades,
        validated: values.validated,
    };
};

const num = {setValueAs: (value: unknown) => value === "" || value == null ? null : Number(value)};
const round2 = (value: number) => Math.round(value * 100) / 100;

const NumberInput = (props: React.InputHTMLAttributes<HTMLInputElement>) =>
    <input type="number" inputMode="decimal" className="input input-sm w-full" {...props}/>;

export const EvaluationSchemeForm = ({scheme, canEdit}: { scheme: EvaluationScheme; canEdit: boolean }) => {
    const queryClient = useQueryClient();
    const [formError, setFormError] = useState<string | null>(null);

    const {register, control, handleSubmit, reset, setValue, formState: {errors, isDirty, isSubmitting}} =
        useForm<EvaluationSchemeFormValues>({
            resolver: yupResolver(evaluationSchemeSchema),
            defaultValues: toFormValues(scheme),
        });
    const groups = useFieldArray({control, name: "groupWeights"});
    const [formulaType, rounding, groupWeights, noRepeatGrades] =
        useWatch({control, name: ["formulaType", "rounding", "groupWeights", "noRepeatGrades"]});

    const qualitative = formulaType === "QUALITATIVE";
    const grouped = formulaType === "WEIGHTED_COMPETENCY_GROUPS";
    const groupTotal = round2((groupWeights ?? []).reduce((sum, group) => sum + (Number(group?.weight) || 0), 0));
    const groupsOk = groupTotal === 100;

    const toggleNoRepeat = (grade: number) => {
        const next = noRepeatGrades.includes(grade) ? noRepeatGrades.filter((value) => value !== grade) : [...noRepeatGrades, grade].sort((a, b) => a - b);
        setValue("noRepeatGrades", next, {shouldDirty: true, shouldValidate: true});
    };

    const submit = handleSubmit(async (values) => {
        setFormError(null);
        try {
            const saved = await service.save(scheme.id, toRequest(values));
            queryClient.setQueryData<EvaluationScheme[]>(EVALUATION_SCHEMES_KEY,
                (current) => current?.map((item) => item.id === saved.id ? saved : item));
            reset(toFormValues(saved));
            toast.success(`Esquema de ${scheme.educationLevel.name} guardado.`);
        } catch (error) {
            setFormError(apiErrorMessage(error, "No se pudo guardar el esquema de evaluación."));
        }
    });

    return (
        <form onSubmit={(event) => void submit(event)} noValidate className="space-y-6">
            {formError && <ErrorNotice>{formError}</ErrorNotice>}

            <fieldset disabled={!canEdit || isSubmitting} className="space-y-6 border-0 p-0">
                <SurfaceCard title="Fórmula y escala" description="Cómo se calcula la nota final y desde qué nota se aprueba.">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        <ConfigField label="Fórmula" required error={errors.formulaType?.message} className="sm:col-span-2 lg:col-span-3">
                            <select className="select select-sm w-full" {...register("formulaType")}>
                                {Object.entries(FormulaTypeLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                            </select>
                        </ConfigField>
                        {qualitative ? (
                            <p className="text-sm sm:col-span-2 lg:col-span-3" style={{color: "var(--text-secondary)"}}>
                                El esquema cualitativo usa una escala descriptiva: no tiene nota mínima, escala ni pesos por grupo.
                            </p>
                        ) : (
                            <>
                                <ConfigField label="Escala: mínimo" required error={errors.scaleMin?.message}>
                                    <NumberInput step="0.01" min={0} {...register("scaleMin", num)}/>
                                </ConfigField>
                                <ConfigField label="Escala: máximo" required error={errors.scaleMax?.message}>
                                    <NumberInput step="0.01" min={0} {...register("scaleMax", num)}/>
                                </ConfigField>
                                <ConfigField label="Nota mínima para aprobar" required error={errors.minPassing?.message}>
                                    <NumberInput step="0.01" min={0} {...register("minPassing", num)}/>
                                </ConfigField>
                            </>
                        )}
                        <ConfigField label="Redondeo" required error={errors.rounding?.message}>
                            <select className="select select-sm w-full" {...register("rounding")}>
                                {Object.entries(ScoreRoundingLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                            </select>
                        </ConfigField>
                        <ConfigField label="Decimales del redondeo" error={errors.roundingDecimals?.message}
                                     hint={rounding === "NONE" ? "Sin redondeo, la nota conserva cuatro decimales." : undefined}>
                            <select className="select select-sm w-full" disabled={rounding === "NONE"}
                                    {...register("roundingDecimals", num)}>
                                <option value={0}>0</option>
                                <option value={1}>1</option>
                                <option value={2}>2</option>
                            </select>
                        </ConfigField>
                    </div>
                </SurfaceCard>

                {grouped && (
                    <SurfaceCard title="Pesos de los grupos de competencias"
                                 description="Cada grupo reúne competencias consecutivas y pesa un porcentaje de la nota final. Los pesos deben sumar 100."
                                 actions={
                                     <span aria-live="polite" className={`detail-badge ${groupsOk ? "detail-badge-success" : "detail-badge-muted"}`}>
                                         <i className={`fa ${groupsOk ? "fa-circle-check" : "fa-triangle-exclamation"} me-1`} aria-hidden="true"/>
                                         Suma: {groupTotal} de 100
                                     </span>
                                 }>
                        <div className="space-y-3">
                            {groups.fields.length === 0 && (
                                <p className="text-sm" style={{color: "var(--text-secondary)"}}>Aún no hay grupos. Agrega el primero.</p>
                            )}
                            {groups.fields.map((field, index) => (
                                <div key={field.id} className="grid grid-cols-[1fr_1fr_auto] items-start gap-3">
                                    <ConfigField label={`Grupo ${index + 1}: competencias`} error={errors.groupWeights?.[index]?.competencies?.message}>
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
                            ))}
                            {errors.groupWeights?.message && (
                                <p role="alert" className="text-xs text-red-600"><i className="fa fa-warning mr-1" aria-hidden="true"/>{errors.groupWeights.message}</p>
                            )}
                            <button type="button" className="btn btn-sm" disabled={groups.fields.length >= MAX_GROUPS}
                                    onClick={() => groups.append({competencies: 1, weight: 0})}>
                                <i className="fa fa-plus me-2" aria-hidden="true"/>Agregar grupo
                            </button>
                        </div>
                    </SurfaceCard>
                )}

                <SurfaceCard title="Recuperación, completiva y extraordinaria"
                             description="Deja los dos pesos de una evaluación vacíos si no se aplica; si se aplica, deben sumar 100.">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <ConfigField label="Modo de recuperación" required error={errors.recoveryMode?.message} className="sm:col-span-2">
                            <select className="select select-sm w-full" {...register("recoveryMode")}>
                                {Object.entries(RecoveryModeLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                            </select>
                        </ConfigField>
                        <ConfigField label="Completiva: peso de la nota final (%)" error={errors.completivaGradeWeight?.message ?? errors.completivaExamWeight?.message}>
                            <NumberInput step="0.01" min={0} max={100} {...register("completivaGradeWeight", num)}/>
                        </ConfigField>
                        <ConfigField label="Completiva: peso del examen (%)">
                            <NumberInput step="0.01" min={0} max={100} {...register("completivaExamWeight", num)}/>
                        </ConfigField>
                        <ConfigField label="Extraordinaria: peso de la nota final (%)" error={errors.extraGradeWeight?.message ?? errors.extraExamWeight?.message}>
                            <NumberInput step="0.01" min={0} max={100} {...register("extraGradeWeight", num)}/>
                        </ConfigField>
                        <ConfigField label="Extraordinaria: peso del examen (%)">
                            <NumberInput step="0.01" min={0} max={100} {...register("extraExamWeight", num)}/>
                        </ConfigField>
                    </div>
                </SurfaceCard>

                <SurfaceCard title="Asistencia y repitencia" description="Condiciones para aprobar el año escolar.">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <ConfigField label="Asistencia mínima (%)" error={errors.minAttendancePct?.message}>
                            <NumberInput step="0.01" min={0} max={100} {...register("minAttendancePct", num)}/>
                        </ConfigField>
                        <ConfigField label="Tardanzas por ausencia" error={errors.tardiesPerAbsence?.message} hint="Cuántas tardanzas cuentan como una ausencia.">
                            <NumberInput step="1" min={1} max={20} {...register("tardiesPerAbsence", num)}/>
                        </ConfigField>
                        <ConfigField label="Áreas reprobadas para repetir" error={errors.failAreasRepeat?.message}>
                            <NumberInput step="1" min={1} max={30} {...register("failAreasRepeat", num)}/>
                        </ConfigField>
                    </div>
                    <fieldset className="mt-4 border-0 p-0">
                        <legend className="mb-1 text-xs font-semibold" style={{color: "var(--text-secondary)"}}>Grados sin repitencia</legend>
                        <div className="flex flex-wrap gap-x-5 gap-y-2">
                            {GRADE_ORDINALS.map((grade) => (
                                <label key={grade} className="flex items-center gap-2 text-sm" style={{color: "var(--text-primary)"}}>
                                    <input type="checkbox" className="h-4 w-4" checked={noRepeatGrades.includes(grade)} onChange={() => toggleNoRepeat(grade)}/>
                                    {grade}.º
                                </label>
                            ))}
                        </div>
                        {errors.noRepeatGrades?.message && <p role="alert" className="mt-1 text-xs text-red-600">{errors.noRepeatGrades.message}</p>}
                    </fieldset>
                </SurfaceCard>

                <SurfaceCard title="Validación">
                    <label className="flex items-start gap-2 text-sm" style={{color: "var(--text-primary)"}}>
                        <input type="checkbox" className="mt-1 h-4 w-4" {...register("validated")}/>
                        <span>
                            Confirmo que estos valores fueron validados con la {ORDINANCE}.
                            <span className="block text-xs" style={{color: "var(--text-tertiary)"}}>
                                Al guardar con esta casilla marcada, el esquema deja de mostrarse como no validado.
                            </span>
                        </span>
                    </label>
                </SurfaceCard>
            </fieldset>

            {canEdit ? (
                <div className="flex items-center justify-end gap-2">
                    <button type="button" className="btn btn-sm" disabled={!isDirty || isSubmitting}
                            onClick={() => {reset(toFormValues(scheme)); setFormError(null);}}>
                        Descartar cambios
                    </button>
                    <button type="submit" className="btn btn-sm btn-primary" disabled={!isDirty || isSubmitting}>
                        {isSubmitting ? "Guardando..." : "Guardar"}
                        <i className={`fa ${isSubmitting ? "fa-spinner fa-spin" : "fa-save"} ms-2`} aria-hidden="true"/>
                    </button>
                </div>
            ) : (
                <p className="text-xs" style={{color: "var(--text-tertiary)"}}>Solo lectura: tu rol no tiene permiso para editar los esquemas de evaluación.</p>
            )}
        </form>
    );
};
