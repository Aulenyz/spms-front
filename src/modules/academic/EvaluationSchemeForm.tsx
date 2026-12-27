import {useState} from "react";
import {FieldErrors, FormProvider, useForm} from "react-hook-form";
import {yupResolver} from "@hookform/resolvers/yup";
import {useQueryClient} from "@tanstack/react-query";
import {toast} from "react-toastify";

import {EvaluationScheme} from "../../domain/model/academic/EvaluationScheme.ts";
import {EvaluationSchemeService} from "../../services/academic/EvaluationSchemeService.ts";
import {evaluationSchemeSchema, EvaluationSchemeFormValues} from "../../schemas/EvaluationSchemeSchema.ts";
import {apiErrorMessage} from "../../utils/apiError.ts";
import {Button} from "../../components/ui/Button.tsx";
import {FormFooter} from "../../components/forms/FormFooter.tsx";
import {FormIntro} from "../../components/forms/FormIntro.tsx";
import {LeftModal} from "../../components/shared/LeftModal.tsx";
import {DiscardChangesDialog} from "../../components/overlay/DiscardChangesDialog.tsx";
import {ErrorNotice} from "./ConfigField.tsx";
import {EVALUATION_SCHEMES_KEY} from "./evaluationSchemeConstants.ts";
import {SchemeAttendanceTab} from "./SchemeAttendanceTab.tsx";
import {SchemeGradingTab} from "./SchemeGradingTab.tsx";
import {SchemePromotionTab} from "./SchemePromotionTab.tsx";
import {SchemeRecoveryTab} from "./SchemeRecoveryTab.tsx";
import {SchemeOverview} from "./SchemeOverview.tsx";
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
    validated: "validation",
};

/** Pestañas que tienen campos con error, en el orden en que se muestran. */
const tabsWithErrors = (errors: FieldErrors<EvaluationSchemeFormValues>): Set<SchemeTabKey> =>
    new Set((Object.keys(errors) as Array<keyof EvaluationSchemeFormValues>).map((field) => FIELD_TAB[field]));

type EvaluationSchemeFormProps = {
    scheme: EvaluationScheme;
    canEdit: boolean;
};

export const EvaluationSchemeForm = ({scheme, canEdit}: EvaluationSchemeFormProps) => {
    const queryClient = useQueryClient();
    const [formError, setFormError] = useState<string | null>(null);
    const [validating, setValidating] = useState(false);
    /** Sección que se está editando en el panel lateral; null = panel cerrado. */
    const [editing, setEditing] = useState<SchemeTabKey | null>(null);

    const form = useForm<EvaluationSchemeFormValues>({
        resolver: yupResolver(evaluationSchemeSchema),
        defaultValues: toFormValues(scheme),
    });
    const {handleSubmit, reset, formState: {isDirty, isSubmitting}} = form;
    const sections = sectionsFor(scheme.educationLevel.code, scheme);
    const level = scheme.educationLevel.code;
    const section = sections.find((item) => item.key === editing);
    const locked = !canEdit || isSubmitting;

    const discard = () => {
        reset(toFormValues(scheme));
        setFormError(null);
    };

    const [confirmingClose, setConfirmingClose] = useState(false);
    const leave = () => {
        setConfirmingClose(false);
        discard();
        setEditing(null);
    };
    const close = () => {
        if (isDirty) setConfirmingClose(true);
        else leave();
    };

    /** La validación se guarda sola al marcar la casilla de su tarjeta, con el resto de valores ya guardados. */
    const validate = async (validated: boolean) => {
        setValidating(true);
        try {
            const saved = await service.save(scheme.id, toRequest({...toFormValues(scheme), validated}));
            queryClient.setQueryData<EvaluationScheme[]>(EVALUATION_SCHEMES_KEY,
                (current) => current?.map((item) => item.id === saved.id ? saved : item));
            toast.success(validated ? `Esquema de ${scheme.educationLevel.name} validado con éxito.` : `Esquema de ${scheme.educationLevel.name} marcado como sin validar con éxito.`);
        } catch (error) {
            toast.error(apiErrorMessage(error, "No se pudo cambiar la validación del esquema."));
        } finally {
            setValidating(false);
        }
    };

    const submit = handleSubmit(async (values) => {
        setFormError(null);
        try {
            // La validación no se edita en las secciones: se envía la que el esquema tiene ahora.
            const saved = await service.save(scheme.id, toRequest({...values, validated: Boolean(scheme.validated)}));
            queryClient.setQueryData<EvaluationScheme[]>(EVALUATION_SCHEMES_KEY,
                (current) => current?.map((item) => item.id === saved.id ? saved : item));
            reset(toFormValues(saved));
            toast.success(`Esquema de ${scheme.educationLevel.name} guardado con éxito.`);
            setEditing(null);
        } catch (error) {
            setFormError(apiErrorMessage(error, "No se pudo guardar el esquema de evaluación."));
        }
    }, (invalid) => {
        const failing = tabsWithErrors(invalid);
        const first = sections.find((item) => failing.has(item.key));
        if (first) setEditing(first.key);
        setFormError("Revisa los campos marcados: hay datos que no son válidos.");
    });

    return (
        <FormProvider {...form}>
            {!canEdit && (
                <p className="mb-3 text-xs" style={{color: "var(--text-tertiary)"}}>
                    Solo lectura: tu rol no tiene permiso para editar los esquemas de evaluación.
                </p>
            )}
            <SchemeOverview scheme={scheme} sections={sections} canEdit={canEdit} onEdit={(key) => {discard(); setEditing(key);}}
                            onValidate={(value) => void validate(value)} validating={validating}/>

            <LeftModal title={section ? `${canEdit ? "Editar" : "Ver"} ${section.label.toLowerCase()}` : ""} isOpen={Boolean(section)} onClose={close}
                       className="w-[min(620px,100vw)]">
                {section && (
                    <form onSubmit={(event) => void submit(event)} noValidate className="flex h-full min-h-0 flex-col">
                        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 pb-4 pt-4">
                            <FormIntro icon={section.icon}>{section.description}</FormIntro>
                            {formError && <ErrorNotice>{formError}</ErrorNotice>}
                            {/* Un fieldset deshabilitado bloquea todos sus campos a la vez (solo lectura o guardando). */}
                            <fieldset disabled={locked} className="min-w-0 border-0 p-0">
                                {section.key === "grading" && <SchemeGradingTab/>}
                                {section.key === "recovery" && <SchemeRecoveryTab showSecondChances={usesSecondChances(level, scheme)}/>}
                                {section.key === "attendance" && <SchemeAttendanceTab/>}
                                {section.key === "promotion" && <SchemePromotionTab level={level}/>}
                            </fieldset>
                        </div>
                        {canEdit ? (
                            <FormFooter onCancel={close} pending={isSubmitting} disabled={!isDirty}/>
                        ) : (
                            <div className="flex shrink-0 justify-end border-t border-line px-5 py-3">
                                <Button variant="secondary" size="sm" onClick={close}>Cerrar</Button>
                            </div>
                        )}
                    </form>
                )}
                <DiscardChangesDialog isOpen={confirmingClose} onKeep={() => setConfirmingClose(false)} onDiscard={leave}/>
            </LeftModal>
        </FormProvider>
    );
};
