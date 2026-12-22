import {useEffect, useState} from "react";
import {FieldErrors, FormProvider, useForm} from "react-hook-form";
import {yupResolver} from "@hookform/resolvers/yup";
import {useQueryClient} from "@tanstack/react-query";
import {toast} from "react-toastify";

import {EvaluationScheme} from "../../domain/model/academic/EvaluationScheme.ts";
import {EvaluationSchemeService} from "../../services/academic/EvaluationSchemeService.ts";
import {evaluationSchemeSchema, EvaluationSchemeFormValues} from "../../schemas/EvaluationSchemeSchema.ts";
import {apiErrorMessage} from "../../utils/apiError.ts";
import {Badge} from "../../components/ui/Badge.tsx";
import {Button} from "../../components/ui/Button.tsx";
import {SideNav} from "../../components/ui/layout/SideNav.tsx";
import {ErrorNotice} from "./ConfigField.tsx";
import {EVALUATION_SCHEMES_KEY} from "./evaluationSchemeConstants.ts";
import {SchemeAttendanceTab} from "./SchemeAttendanceTab.tsx";
import {SchemeGradingTab} from "./SchemeGradingTab.tsx";
import {SchemePromotionTab} from "./SchemePromotionTab.tsx";
import {SchemeRecoveryTab} from "./SchemeRecoveryTab.tsx";
import {SchemeSummaryTab} from "./SchemeSummaryTab.tsx";
import {PanelHeading} from "./SchemeUi.tsx";
import {sectionsFor, usesSecondChances} from "./schemeSections.ts";
import {toFormValues, toRequest} from "./schemeFormModel.ts";
import {SchemeTabKey} from "./schemeSummary.ts";

const service = EvaluationSchemeService.instance;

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
    const sections = sectionsFor(scheme.educationLevel.code, scheme);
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
        const failing = tabsWithErrors(invalid);
        const first = sections.find((item) => failing.has(item.key));
        if (first) setTab(first.key);
        setFormError("Revisa los campos marcados: hay datos que no son válidos.");
    });

    const level = scheme.educationLevel.code;
    const current = sections.find((item) => item.key === tab) ?? sections[0];

    return (
        <FormProvider {...form}>
            <form onSubmit={(event) => void submit(event)} noValidate className="space-y-4">
                {formError && <ErrorNotice>{formError}</ErrorNotice>}
                {!canEdit && (
                    <p className="text-xs" style={{color: "var(--text-tertiary)"}}>
                        Solo lectura: tu rol no tiene permiso para editar los esquemas de evaluación.
                    </p>
                )}

                <div className="flex flex-col gap-5 lg:flex-row">
                    <SideNav label={`Secciones del esquema de ${scheme.educationLevel.name}`} idPrefix="scheme" active={current.key}
                             onSelect={(key) => setTab(key as SchemeTabKey)}
                             items={sections.map((item) => ({
                                 key: item.key, label: item.label, icon: item.icon, flag: errorTabs.has(item.key) ? "Revisar" : undefined,
                             }))}/>

                    <div className="min-w-0 flex-1 space-y-4">
                        {/* Todas las secciones siguen montadas (solo se ocultan) para conservar lo escrito y sus errores. */}
                        {sections.map((item) => (
                            <div key={item.key} role="tabpanel" id={`scheme-panel-${item.key}`} aria-labelledby={`scheme-tab-${item.key}`}
                                 hidden={current.key !== item.key} className="space-y-4">
                                <PanelHeading title={item.label}>{item.description}</PanelHeading>
                                {item.key === "summary" ? (
                                    <SchemeSummaryTab levelName={scheme.educationLevel.name} savedValidated={Boolean(scheme.validated)}
                                                      canEdit={canEdit} disabled={locked} available={sections.map((section) => section.key)} onGoTo={setTab}/>
                                ) : (
                                    // Un fieldset deshabilitado bloquea todos sus campos a la vez (solo lectura o guardando).
                                    <fieldset disabled={locked} className="min-w-0 border-0 p-0">
                                        {item.key === "grading" && <SchemeGradingTab/>}
                                        {item.key === "recovery" && <SchemeRecoveryTab showSecondChances={usesSecondChances(level, scheme)}/>}
                                        {item.key === "attendance" && <SchemeAttendanceTab/>}
                                        {item.key === "promotion" && <SchemePromotionTab level={level}/>}
                                    </fieldset>
                                )}
                            </div>
                        ))}
                    </div>
                </div>

                {canEdit && isDirty && (
                    <div role="region" aria-label="Cambios pendientes"
                         className="surface-card sticky bottom-3 z-10 flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                        <Badge tone="warning" dot>Cambios sin guardar</Badge>
                        <div className="flex items-center gap-2">
                            <Button variant="secondary" size="sm" disabled={isSubmitting} onClick={() => {reset(toFormValues(scheme)); setFormError(null);}}>
                                Descartar cambios
                            </Button>
                            <Button type="submit" size="sm" loading={isSubmitting} leadingIcon="fa-save">
                                {isSubmitting ? "Guardando..." : "Guardar"}
                            </Button>
                        </div>
                    </div>
                )}
            </form>
        </FormProvider>
    );
};
