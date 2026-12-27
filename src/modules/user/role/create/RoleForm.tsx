import {useMemo, useState} from "react";
import {toast} from "react-toastify";

import {RoleFormValues} from "../../../../domain/model/user/user.ts";
import {AssistantService} from "../../../../services/assistant/AssistantService.ts";
import {useAiAssistant} from "../../../assistant/useAiAssistant.ts";
import {AiNoticeMessage} from "../../../assistant/AiNoticeMessage.tsx";
import {RoleService} from "../../../../services/user/RoleService.ts";
import {apiErrorDetail} from "../../../../utils/apiError.ts";
import {FormField} from "../../../../components/forms/FormField.tsx";
import {FormFooter} from "../../../../components/forms/FormFooter.tsx";
import {FormIntro} from "../../../../components/forms/FormIntro.tsx";

const roleService = RoleService.instance;

export const RoleForm = ({onSubmit, onCancel}: { onSubmit?: () => void; onCancel: () => void }) => {
    const [submitting, setSubmitting] = useState(false);
    const [errors, setErrors] = useState<Partial<Record<keyof RoleFormValues, string>>>({});
    const [values, setValues] = useState<RoleFormValues>({
        name: "",
        description: "",
    });

    // La IA escribe la descripción a partir del nombre solo cuando se pulsa el botón.
    const {enabled: aiEnabled, notice: aiNotice, report: reportAi, clear: clearAi} = useAiAssistant();
    const trimmedName = values.name.trim();
    const [suggesting, setSuggesting] = useState(false);
    const [suggested, setSuggested] = useState(false);
    const [manual, setManual] = useState(false);
    const canSuggest = aiEnabled && trimmedName.length >= 3;

    const suggest = async () => {
        if (!canSuggest) return;
        setSuggesting(true);
        clearAi();
        try {
            const {description} = await AssistantService.instance.describe("role", trimmedName);
            setField("description", description);
            setManual(false);
            setSuggested(true);
        } catch (error) {
            reportAi(error); // Sin IA, la descripción se escribe a mano.
        } finally {
            setSuggesting(false);
        }
    };

    const canSubmit = useMemo(() => {
        return Boolean(values.name.trim()) && Boolean(values.description.trim());
    }, [values]);

    const setField = (key: keyof RoleFormValues, value: string) => {
        setValues((prev) => ({...prev, [key]: value}));
        setErrors((prev) => ({...prev, [key]: undefined}));
    };

    const validateLocal = () => {
        const nextErrors: Partial<Record<keyof RoleFormValues, string>> = {};
        if (!values.name.trim()) nextErrors.name = "El nombre es obligatorio.";
        if (!values.description.trim()) nextErrors.description = "La descripción es obligatoria.";
        setErrors(nextErrors);
        return Object.keys(nextErrors).length === 0;
    };

    const submit = async () => {
        if (submitting) return;
        if (!validateLocal()) return;

        setSubmitting(true);
        try {
            const payload: RoleFormValues = {
                name: values.name.trim(),
                description: values.description.trim(),
            };

            if (await roleService.existsByName(payload.name)) {
                setErrors((prev) => ({...prev, name: "El nombre del rol ya existe."}));
                return;
            }

            await roleService.create("", payload);
            toast.success("Rol creado con éxito.");
            onSubmit?.();
        } catch (error) {
            toast.error(apiErrorDetail(error, "No se pudo crear el rol."));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <form
            noValidate
            className="flex h-full min-h-0 flex-col"
            onSubmit={(event) => {
                event.preventDefault();
                void submit();
            }}
        >
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 pb-4 pt-4">
                <FormIntro icon="fa-user-shield">
                    Define el nombre y la descripción del rol que se asignará a los usuarios.
                </FormIntro>

                <FormField label="Nombre" required error={errors.name}>
                    <input
                        className="input input-sm w-full"
                        placeholder="Nombre del rol"
                        maxLength={24}
                        value={values.name}
                        onChange={(event) => setField("name", event.target.value)}
                    />
                </FormField>

                <div className="space-y-1.5">
                    <FormField label="Descripción" required error={errors.description}>
                        {({id, describedBy, invalid}) => (
                            <div className="flex items-start gap-2">
                                <textarea
                                    id={id}
                                    aria-label="Descripción del rol"
                                    aria-describedby={describedBy}
                                    aria-invalid={invalid || undefined}
                                    aria-required
                                    className="input h-auto min-h-[120px] w-full min-w-0 flex-1 resize-none py-3 leading-relaxed"
                                    placeholder={aiEnabled ? "Escríbela o pulsa el botón para que la IA la sugiera" : "Describe el objetivo de este rol"}
                                    maxLength={200}
                                    value={values.description}
                                    onChange={(event) => { setField("description", event.target.value); setManual(true); }}
                                />
                                {aiEnabled && (
                                    <button type="button" className="btn btn-sm btn-square mt-1 shrink-0" disabled={!canSuggest || suggesting}
                                            title={suggested ? "Otra sugerencia con IA" : "Sugerir con IA"} aria-label="Sugerir descripción con IA"
                                            onClick={() => void suggest()}>
                                        <i className={`fa ${suggesting ? "fa-spinner fa-spin" : "fa-wand-magic-sparkles"}`} style={{color: "var(--accent)"}} aria-hidden="true"/>
                                    </button>
                                )}
                            </div>
                        )}
                    </FormField>
                    {(suggesting || (suggested && !manual)) && (
                        <p className="text-xs" style={{color: "var(--text-tertiary)"}}>
                            {suggesting ? "La IA está escribiendo la descripción…" : "Sugerida por IA; puedes editarla."}
                        </p>
                    )}
                    <AiNoticeMessage notice={aiNotice} onRetry={() => void suggest()} busy={suggesting}/>
                </div>
            </div>

            <FormFooter onCancel={onCancel} pending={submitting} disabled={!canSubmit}/>
        </form>
    );
};
