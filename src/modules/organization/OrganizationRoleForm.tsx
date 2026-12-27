import {FormEvent, useMemo, useState} from "react";
import {toast} from "react-toastify";
import {apiErrorDetail} from "../../utils/apiError.ts";
import {AssistantService} from "../../services/assistant/AssistantService.ts";
import {useAiAssistant} from "../assistant/useAiAssistant.ts";
import {AiNoticeMessage} from "../assistant/AiNoticeMessage.tsx";
import {OrganizationAdminService} from "../../services/organization/OrganizationAdminService.ts";
import {FormField} from "../../components/forms/FormField.tsx";
import {FormFooter} from "../../components/forms/FormFooter.tsx";
import {FormIntro} from "../../components/forms/FormIntro.tsx";

export const OrganizationRoleForm = ({organizationId, onSaved, onCancel}: {
    organizationId: number;
    onSaved: () => void;
    onCancel: () => void;
}) => {
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [submitting, setSubmitting] = useState(false);
    // La IA escribe la descripción a partir del nombre solo cuando se pulsa el botón.
    const {enabled: aiEnabled, notice: aiNotice, report: reportAi, clear: clearAi} = useAiAssistant();
    const [suggesting, setSuggesting] = useState(false);
    const [suggested, setSuggested] = useState(false);
    const [manual, setManual] = useState(false);
    const canSuggest = aiEnabled && name.trim().length >= 3;

    const suggest = async () => {
        if (!canSuggest) return;
        setSuggesting(true);
        clearAi();
        try {
            const {description: text} = await AssistantService.instance.describe("role", name.trim());
            setDescription(text);
            setManual(false);
            setSuggested(true);
        } catch (error) {
            reportAi(error); // Sin IA, la descripción se escribe a mano.
        } finally {
            setSuggesting(false);
        }
    };

    const canSubmit = useMemo(() => Boolean(name.trim() && description.trim()), [name, description]);

    const submit = async () => {
        if (!canSubmit || submitting) return;
        setSubmitting(true);
        try {
            await OrganizationAdminService.instance.createRole(organizationId, {name: name.trim(), description: description.trim()});
            toast.success("Rol creado con éxito.");
            onSaved();
        } catch (error: unknown) {
            toast.error(apiErrorDetail(error, "No se pudo crear el rol."));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <form noValidate className="flex h-full min-h-0 flex-col" onSubmit={(event: FormEvent) => {
            event.preventDefault();
            void submit();
        }}>
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 pb-4 pt-4">
                <FormIntro icon="fa-user-shield">
                    Crea un rol que estará disponible únicamente para esta organización.
                </FormIntro>

                <FormField label="Nombre" required>
                    <input className="input input-sm w-full" placeholder="Nombre del rol" maxLength={24}
                           value={name} onChange={(event) => setName(event.target.value)}/>
                </FormField>

                <div className="space-y-1.5">
                    <FormField label="Descripción" required>
                        {({id}) => (
                            <div className="flex items-start gap-2">
                                <textarea
                                    id={id}
                                    aria-required
                                    maxLength={200}
                                    className="input h-auto min-h-[120px] w-full min-w-0 flex-1 resize-none py-3 leading-relaxed"
                                    placeholder={aiEnabled ? "Escríbela o pulsa el botón para que la IA la sugiera" : "Describe el objetivo de este rol"}
                                    value={description}
                                    onChange={(event) => { setDescription(event.target.value); setManual(true); }}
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
