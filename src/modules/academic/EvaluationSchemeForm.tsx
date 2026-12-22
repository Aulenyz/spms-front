import {useEffect, useState} from "react";
import {FieldErrors, FormProvider, useForm} from "react-hook-form";
import {yupResolver} from "@hookform/resolvers/yup";
import {useQueryClient} from "@tanstack/react-query";
import {toast} from "react-toastify";
import clsx from "clsx";

import {EvaluationScheme} from "../../domain/model/academic/EvaluationScheme.ts";
import {EvaluationSchemeService} from "../../services/academic/EvaluationSchemeService.ts";
import {evaluationSchemeSchema, EvaluationSchemeFormValues} from "../../schemas/EvaluationSchemeSchema.ts";
import {apiErrorMessage} from "../../utils/apiError.ts";
import {ErrorNotice} from "./ConfigField.tsx";
import {EVALUATION_SCHEMES_KEY} from "./evaluationSchemeConstants.ts";
import {SchemeAttendanceTab} from "./SchemeAttendanceTab.tsx";
import {SchemeGradingTab} from "./SchemeGradingTab.tsx";
import {SchemePromotionTab} from "./SchemePromotionTab.tsx";
import {SchemeRecoveryTab} from "./SchemeRecoveryTab.tsx";
import {SchemeSummaryTab} from "./SchemeSummaryTab.tsx";
import {toFormValues, toRequest} from "./schemeFormModel.ts";
import {SchemeTabKey} from "./schemeSummary.ts";

const service = EvaluationSchemeService.instance;

const TABS: Array<{ key: SchemeTabKey; label: string; icon: string }> = [
    {key: "summary", label: "Resumen", icon: "fa-list-check"},
    {key: "grading", label: "Cálculo de notas", icon: "fa-calculator"},
    {key: "recovery", label: "Recuperaciones", icon: "fa-rotate-left"},
    {key: "attendance", label: "Asistencia", icon: "fa-calendar-check"},
    {key: "promotion", label: "Promoción", icon: "fa-graduation-cap"},
];

const FIELD_TAB: Record<keyof EvaluationSchemeFormValues, SchemeTabKey> = {
    formulaType: "grading", scaleMin: "grading", scaleMax: "grading", minPassing: "grading",
    rounding: "grading", roundingDecimals: "grading", groupWeights: "grading",
    recoveryMode: "recovery", completivaGradeWeight: "recovery", completivaExamWeight: "recovery",
    extraGradeWeight: "recovery", extraExamWeight: "recovery",
    minAttendancePct: "attendance", tardiesPerAbsence: "attendance",
    failAreasRepeat: "promotion", noRepeatGrades: "promotion",
    validated: "summary",
};

/** Pestañas que tienen campos con error, en el orden en que se muestran. */
const tabsWithErrors = (errors: FieldErrors<EvaluationSchemeFormValues>): Set<SchemeTabKey> =>
    new Set((Object.keys(errors) as Array<keyof EvaluationSchemeFormValues>).map((field) => FIELD_TAB[field]));

type EvaluationSchemeFormProps = {
    scheme: EvaluationScheme;
    canEdit: boolean;
    /** Avisa a la página si hay cambios sin guardar, para confirmar antes de cambiar de nivel. */
    onDirtyChange?: (dirty: boolean) => void;
};

export const EvaluationSchemeForm = ({scheme, canEdit, onDirtyChange}: EvaluationSchemeFormProps) => {
    const queryClient = useQueryClient();
    const [formError, setFormError] = useState<string | null>(null);
    const [tab, setTab] = useState<SchemeTabKey>("summary");

    const form = useForm<EvaluationSchemeFormValues>({
        resolver: yupResolver(evaluationSchemeSchema),
        defaultValues: toFormValues(scheme),
    });
    const {handleSubmit, reset, formState: {errors, isDirty, isSubmitting, submitCount}} = form;
    const locked = !canEdit || isSubmitting;
    const errorTabs = submitCount > 0 ? tabsWithErrors(errors) : new Set<SchemeTabKey>();

    useEffect(() => {
        onDirtyChange?.(isDirty);
        return () => onDirtyChange?.(false);
    }, [isDirty, onDirtyChange]);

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
    }, (invalid) => {
        const first = TABS.find((item) => tabsWithErrors(invalid).has(item.key));
        if (first) setTab(first.key);
        setFormError("Revisa los campos marcados: hay datos que no son válidos.");
    });

    return (
        <FormProvider {...form}>
            <form onSubmit={(event) => void submit(event)} noValidate className="space-y-4">
                <nav className="section-tabs w-fit max-w-full" role="tablist" aria-label="Secciones del esquema">
                    {TABS.map((item) => (
                        <button key={item.key} type="button" role="tab" id={`scheme-tab-${item.key}`} aria-selected={tab === item.key}
                                aria-controls={`scheme-panel-${item.key}`} onClick={() => setTab(item.key)}
                                className={clsx("section-tab", tab === item.key && "section-tab-active")}>
                            <i className={`fa ${item.icon}`} aria-hidden="true"/><span>{item.label}</span>
                            {errorTabs.has(item.key) && <small style={{color: "var(--danger)", background: "var(--danger-soft)"}}>Revisar</small>}
                        </button>
                    ))}
                </nav>

                {formError && <ErrorNotice>{formError}</ErrorNotice>}

                {/* Todas las pestañas siguen montadas (solo se ocultan) para conservar lo escrito y sus errores. */}
                {TABS.map((item) => (
                    <div key={item.key} role="tabpanel" id={`scheme-panel-${item.key}`} aria-labelledby={`scheme-tab-${item.key}`}
                         hidden={tab !== item.key}>
                        {item.key === "summary" ? (
                            <SchemeSummaryTab levelName={scheme.educationLevel.name} savedValidated={Boolean(scheme.validated)}
                                              canEdit={canEdit} disabled={locked} onGoTo={setTab}/>
                        ) : (
                            // Un fieldset deshabilitado bloquea todos sus campos a la vez (solo lectura o guardando).
                            <fieldset disabled={locked} className="min-w-0 border-0 p-0">
                                {item.key === "grading" && <SchemeGradingTab/>}
                                {item.key === "recovery" && <SchemeRecoveryTab/>}
                                {item.key === "attendance" && <SchemeAttendanceTab/>}
                                {item.key === "promotion" && <SchemePromotionTab/>}
                            </fieldset>
                        )}
                    </div>
                ))}

                <div className="surface-card sticky bottom-3 z-10 flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                    {canEdit ? (
                        <>
                            <span className={`billing-pill ${isDirty ? "billing-pill-warning" : "billing-pill-success"}`} aria-live="polite">
                                {isDirty ? "Cambios sin guardar" : "Todo guardado"}
                            </span>
                            <div className="flex items-center gap-2">
                                <button type="button" className="btn btn-sm" disabled={!isDirty || isSubmitting}
                                        onClick={() => {reset(toFormValues(scheme)); setFormError(null);}}>
                                    Descartar cambios
                                </button>
                                <button type="submit" className="btn btn-sm btn-primary" disabled={!isDirty || isSubmitting}>
                                    {isSubmitting ? "Guardando..." : "Guardar"}
                                    <i className={`fa ${isSubmitting ? "fa-spinner fa-spin" : "fa-save"} ms-2`} aria-hidden="true"/>
                                </button>
                            </div>
                        </>
                    ) : (
                        <p className="text-xs" style={{color: "var(--text-tertiary)"}}>Solo lectura: tu rol no tiene permiso para editar los esquemas de evaluación.</p>
                    )}
                </div>
            </form>
        </FormProvider>
    );
};
