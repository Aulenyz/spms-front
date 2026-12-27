import {ChangeEvent, FormEvent, useMemo, useRef, useState} from "react";
import {toast} from "react-toastify";
import {apiErrorDetail, apiErrorMessage} from "../../utils/apiError.ts";
import {Organization} from "../../domain/model/organization/Organization.ts";
import {OrganizationAdminService} from "../../services/organization/OrganizationAdminService.ts";
import {PublicFileService} from "../../services/public/PublicFileService.ts";
import {FormField} from "../../components/forms/FormField.tsx";
import {FormFooter} from "../../components/forms/FormFooter.tsx";
import {FormIntro} from "../../components/forms/FormIntro.tsx";

type OrganizationValues = Pick<Organization, "name" | "document" | "logo">;
const fileService = PublicFileService.instance;

export const OrganizationForm = ({initial, onSaved, onCancel}: {
    initial: Organization | null;
    onSaved: () => void;
    onCancel: () => void;
}) => {
    const inputRef = useRef<HTMLInputElement | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [preview, setPreview] = useState(initial?.logo ?? "");
    const [values, setValues] = useState<OrganizationValues>({name: initial?.name ?? "", document: initial?.document ?? "", logo: initial?.logo ?? ""});
    const [errors, setErrors] = useState<Partial<Record<keyof OrganizationValues, string>>>({});
    const isEdit = Boolean(initial?.id);
    const canSubmit = useMemo(() => Boolean(values.name.trim() && values.document.trim()) && !uploading, [values, uploading]);

    const setField = (key: keyof OrganizationValues, value: string) => {
        setValues((current) => ({...current, [key]: value}));
        setErrors((current) => ({...current, [key]: undefined}));
    };

    const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;
        setUploading(true);
        setPreview(URL.createObjectURL(file));
        try {
            const logo = await fileService.upload(file);
            setField("logo", logo);
            toast.success("Logo cargado con éxito.");
        } catch (error: unknown) {
            setPreview(values.logo ?? "");
            toast.error(apiErrorMessage(error, "No se pudo cargar el logo."));
        } finally {
            setUploading(false);
        }
    };

    const submit = async () => {
        if (submitting || uploading) return;
        const nextErrors: Partial<Record<keyof OrganizationValues, string>> = {};
        if (!values.name.trim()) nextErrors.name = "El nombre es obligatorio.";
        if (!values.document.trim()) nextErrors.document = "El documento es obligatorio.";
        if (Object.keys(nextErrors).length) {
            setErrors(nextErrors);
            return;
        }
        setSubmitting(true);
        try {
            const payload = {name: values.name.trim(), document: values.document.trim(), logo: values.logo || undefined};
            if (initial?.id) await OrganizationAdminService.instance.updateOrganization(initial.id, payload);
            else await OrganizationAdminService.instance.createOrganization(payload);
            toast.success(isEdit ? "Organización actualizada con éxito." : "Organización creada con éxito.");
            onSaved();
        } catch (error: unknown) {
            toast.error(apiErrorDetail(error, "No se pudo guardar la organización."));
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
                <FormIntro icon="fa-building">
                    {isEdit ? "Actualiza los datos generales de la organización." : "Registra una organización; se creará activa por defecto."}
                </FormIntro>

                <div className="flex items-center gap-4 rounded-[20px] border border-line bg-surface-soft p-4">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-line bg-surface">
                        {preview
                            ? <img src={preview} alt="Vista previa del logo" className="h-full w-full object-cover"/>
                            : <i className="fa fa-building text-xl text-fg-muted" aria-hidden="true"/>}
                    </div>
                    <div className="min-w-0">
                        <div className="text-sm font-semibold text-fg">Logo de la organización <span className="font-normal text-fg-muted">(opcional)</span></div>
                        <p className="mt-1 text-xs text-fg-secondary">Selecciona una imagen; se cargará antes de guardar.</p>
                        <button type="button" className="btn btn-sm mt-2" disabled={uploading} onClick={() => inputRef.current?.click()}>
                            <i className={`fa ${uploading ? "fa-spinner fa-spin" : "fa-upload"} me-1`} aria-hidden="true"/>
                            {uploading ? "Cargando..." : preview ? "Cambiar imagen" : "Subir imagen"}
                        </button>
                        <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={(event) => void handleFile(event)}/>
                    </div>
                </div>

                <FormField label="Nombre" required error={errors.name}>
                    <input className="input input-sm w-full" placeholder="Nombre de la organización" maxLength={32}
                           value={values.name} onChange={(event) => setField("name", event.target.value)}/>
                </FormField>

                <FormField label="Documento" required error={errors.document}>
                    <input className="input input-sm w-full" placeholder="RNC o documento" maxLength={9}
                           value={values.document} onChange={(event) => setField("document", event.target.value)}/>
                </FormField>
            </div>

            <FormFooter onCancel={onCancel} pending={submitting} disabled={!canSubmit}/>
        </form>
    );
};
