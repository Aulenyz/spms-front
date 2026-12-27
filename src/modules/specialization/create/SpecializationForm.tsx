import {SpecializationService} from "../../../services/specialization/SpecializationService.ts";
import {NavigateFunction, useNavigate} from "react-router-dom";
import {UseForm} from "../../../domain/types/steoreotype.ts";
import {GradeType, GradeTypeLabel, Specialization, SpecializationFormValues} from "../../../domain/model/course/Course.ts";
import {yupResolver} from "@hookform/resolvers/yup";
import {SpecializationSchema} from "../../../schemas/SpecializationSchema.ts";
import {toast} from "react-toastify";
import {Form} from "../../../components/io/Form.tsx";
import {useForm, useWatch} from "react-hook-form";
import {useState} from "react";
import {AssistantService} from "../../../services/assistant/AssistantService.ts";
import {useAiAssistant} from "../../assistant/useAiAssistant.ts";
import {AiNoticeMessage} from "../../assistant/AiNoticeMessage.tsx";
import {Input} from "../../../components/io/Input.tsx";
import {TextareaInput} from "../../../components/io/TextareaInput.tsx";
import {SelectInput} from "../../../components/io/SelectInput.tsx";
import {apiErrorDetail} from "../../../utils/apiError.ts";

const specializationService: SpecializationService = SpecializationService.instance;

/** Crea un área o, con `specialization`, la edita. */
export const SpecializationForm = ({specialization, onSubmit, onCancel}: { specialization?: Specialization; onSubmit?: () => void; onCancel?: () => void }) => {

    const navigate: NavigateFunction = useNavigate();
    const editing = Boolean(specialization?.id);
    const [saving, setSaving] = useState(false);

    const {
        register,
        handleSubmit,
        setValue,
        control,
        formState: {errors}
    }: UseForm<SpecializationFormValues> = useForm<SpecializationFormValues>({
        resolver: yupResolver(SpecializationSchema),
        defaultValues: specialization
            ? {name: specialization.name ?? "", description: specialization.description ?? "", type: specialization.type}
            : {},
        reValidateMode: 'onChange'
    });

    // La IA escribe la descripción a partir del nombre solo cuando se pulsa el botón.
    const {enabled: aiEnabled, notice: aiNotice, report: reportAi, clear: clearAi} = useAiAssistant();
    const [name, type] = useWatch({control, name: ["name", "type"]});
    const trimmedName = (name ?? "").trim();
    const [manual, setManual] = useState(false);
    const [suggesting, setSuggesting] = useState(false);
    const [suggested, setSuggested] = useState(false);
    const canSuggest = aiEnabled && trimmedName.length >= 4;

    const suggest = async () => {
        if (!canSuggest) return;
        setSuggesting(true);
        clearAi();
        try {
            const {description} = await AssistantService.instance
                .describe("specialization", trimmedName, type ? GradeTypeLabel[type as GradeType] : undefined);
            setValue("description", description, {shouldValidate: true, shouldDirty: true});
            setManual(false);
            setSuggested(true);
        } catch (error) {
            reportAi(error); // Sin IA, la descripción se escribe a mano.
        } finally {
            setSuggesting(false);
        }
    };

    const descriptionField = register("description", {onChange: () => setManual(true)});

    const doCreateSpecialization = (params: SpecializationFormValues) => {
        specializationService.create('', params)
            .then(() => {
                toast.success('Área especializada creada.');
                onSubmit?.();
                navigate('/specializations');
            }, (error) => {
                toast.error(apiErrorDetail(error, 'No se pudo crear el área especializada.'));
            })
    }

    const doUpdateSpecialization = async (params: SpecializationFormValues) => {
        if (!specialization?.id) return;
        setSaving(true);
        try {
            await specializationService.update(specialization.id, params);
            toast.success('Área especializada actualizada.');
            onSubmit?.();
        } catch (error) {
            toast.error(apiErrorDetail(error, 'No se pudo actualizar el área especializada.'));
        } finally {
            setSaving(false);
        }
    }

    return (
        <Form className="py-4" name="Specialization Form" submit={handleSubmit(editing ? doUpdateSpecialization : doCreateSpecialization)}>
            <Input label="Nombre*"
                   placeholder="Nombre del área especializada"
                   error={errors.name?.message}
                   {...register("name")}
            />
            {/* Descripción */}
            <div className="mt-4 flex items-start gap-2">
                <TextareaInput className="min-w-0 flex-1"
                               label="Descripción*"
                               rows={4}
                               placeholder={aiEnabled ? "Escríbela o pulsa el botón para que la IA la sugiera" : "Descripción del área especializada"}
                               error={errors.description?.message}
                               {...descriptionField}
                />
                {aiEnabled ? (
                    <button type="button" className="btn btn-sm btn-square mt-8 shrink-0" disabled={!canSuggest || suggesting}
                            title={suggested ? "Otra sugerencia con IA" : "Sugerir con IA"} aria-label="Sugerir descripción con IA"
                            onClick={() => void suggest()}>
                        <i className={`fa ${suggesting ? "fa-spinner fa-spin" : "fa-wand-magic-sparkles"}`} style={{color: "var(--accent)"}}/>
                    </button>
                ) : <span/>}
            </div>
            <p className="mt-1 min-h-[1.25rem] text-xs" style={{color: "var(--text-tertiary)"}}>
                {suggesting
                    ? "La IA está escribiendo la descripción…"
                    : suggested && !manual ? "Sugerida por IA; puedes editarla." : ""}
            </p>
            <AiNoticeMessage notice={aiNotice} onRetry={() => void suggest()} busy={suggesting}/>
            {/* Tipo */}
            <SelectInput className="mt-4" label="Tipo*" error={errors.type?.message}{...register("type")}>
                <option value="">Selecciona un tipo</option>
                {Object.values(GradeType).filter((type) => type !== GradeType.INITIAL).map((type) => (
                    <option key={type} value={type}>
                        {GradeTypeLabel[type]}
                    </option>
                ))}
            </SelectInput>
            {/* Botón */}
            <div className="absolute bottom-5 left-5 right-5 flex items-center justify-end gap-2">
                {onCancel ? (
                    <button type="button" className="btn btn-sm" onClick={onCancel} disabled={saving}>Cancelar</button>
                ) : <span/>}
                <button type="submit" className="btn btn-sm btn-primary" disabled={saving}>
                    {saving ? "Guardando..." : "Guardar"}
                    <i className={`fa ${saving ? "fa-spinner fa-spin" : "fa-save"} ms-2`}/>
                </button>
            </div>
        </Form>
    );
};