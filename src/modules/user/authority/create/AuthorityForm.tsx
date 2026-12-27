import {useMemo, useState} from "react";
import {toast} from "react-toastify";

import {AuthorityFormValues} from "../../../../domain/model/user/user.ts";
import {AuthorityService} from "../../../../services/user/AuthorityService.ts";
import {apiErrorDetail} from "../../../../utils/apiError.ts";
import {FormField} from "../../../../components/forms/FormField.tsx";
import {FormFooter} from "../../../../components/forms/FormFooter.tsx";
import {FormIntro} from "../../../../components/forms/FormIntro.tsx";

const authorityService = AuthorityService.instance;

export const AuthorityForm = ({onSubmit, onCancel}: { onSubmit?: () => void; onCancel: () => void }) => {
    const [submitting, setSubmitting] = useState(false);
    const [errors, setErrors] = useState<Partial<Record<keyof AuthorityFormValues, string>>>({});
    const [values, setValues] = useState<AuthorityFormValues>({
        key: "",
        name: "",
        description: "",
    });

    const canSubmit = useMemo(() => {
        return Boolean(values.key.trim()) && Boolean(values.name.trim()) && Boolean(values.description.trim());
    }, [values]);

    const setField = (key: keyof AuthorityFormValues, value: string) => {
        setValues((prev) => ({...prev, [key]: value}));
        setErrors((prev) => ({...prev, [key]: undefined}));
    };

    const validateLocal = () => {
        const nextErrors: Partial<Record<keyof AuthorityFormValues, string>> = {};
        if (!values.name.trim()) nextErrors.name = "El nombre es obligatorio.";
        if (!values.key.trim()) nextErrors.key = "El código es obligatorio.";
        else if (!/^[A-Z_]+$/.test(values.key.trim())) nextErrors.key = "Usa solo letras mayúsculas y guion bajo.";
        if (!values.description.trim()) nextErrors.description = "La descripción es obligatoria.";
        setErrors(nextErrors);
        return Object.keys(nextErrors).length === 0;
    };

    const submit = async () => {
        if (submitting) return;
        if (!validateLocal()) return;

        setSubmitting(true);
        try {
            const payload: AuthorityFormValues = {
                name: values.name.trim(),
                key: values.key.trim(),
                description: values.description.trim(),
            };

            if (await authorityService.existsByName(payload.name)) {
                setErrors((prev) => ({...prev, name: "El nombre del permiso ya existe."}));
                return;
            }

            if (await authorityService.existsByKey(payload.key)) {
                setErrors((prev) => ({...prev, key: "Ya existe un permiso con ese código."}));
                return;
            }

            await authorityService.create("", payload);
            toast.success("Permiso creado con éxito.");
            onSubmit?.();
        } catch (error) {
            toast.error(apiErrorDetail(error, "No se pudo crear el permiso."));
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
                <FormIntro icon="fa-sliders">
                    Registra el código técnico, el nombre visible y la descripción del permiso.
                </FormIntro>

                <FormField label="Nombre" required error={errors.name}>
                    <input
                        className="input input-sm w-full"
                        placeholder="Nombre del permiso"
                        maxLength={64}
                        value={values.name}
                        onChange={(event) => setField("name", event.target.value)}
                    />
                </FormField>

                <FormField label="Código" required error={errors.key}>
                    <input
                        className="input input-sm w-full"
                        placeholder="EJEMPLO_PERMISO"
                        maxLength={64}
                        value={values.key}
                        onChange={(event) => setField("key", event.target.value.toUpperCase().replace(/\s+/g, "_"))}
                    />
                </FormField>

                <FormField label="Descripción" required error={errors.description}>
                    {({id, describedBy, invalid}) => (
                        <textarea
                            id={id}
                            aria-label="Descripción del permiso"
                            aria-describedby={describedBy}
                            aria-invalid={invalid || undefined}
                            aria-required
                            className="input h-auto min-h-[120px] w-full resize-none py-3 leading-relaxed"
                            placeholder="Describe cuándo se usa este permiso"
                            maxLength={255}
                            value={values.description}
                            onChange={(event) => setField("description", event.target.value)}
                        />
                    )}
                </FormField>
            </div>

            <FormFooter onCancel={onCancel} pending={submitting} disabled={!canSubmit}/>
        </form>
    );
};
