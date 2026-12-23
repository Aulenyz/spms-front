import {ChangeEvent, useEffect, useRef, useState} from "react";
import {FieldErrors, useForm} from "react-hook-form";
import {yupResolver} from "@hookform/resolvers/yup";
import {useQueryClient} from "@tanstack/react-query";
import {toast} from "react-toastify";

import {Button} from "../../components/ui/Button.tsx";
import {Stepper} from "../../components/ui/Stepper.tsx";
import {LeftModal} from "../../components/shared/LeftModal.tsx";
import {SchoolProfile, SchoolSectorLabel, SchoolZoneLabel} from "../../domain/model/organization/SchoolProfile.ts";
import {Shift} from "../../domain/model/academic/Academic.ts";
import {SchoolProfileService} from "../../services/organization/SchoolProfileService.ts";
import {PublicFileService} from "../../services/public/PublicFileService.ts";
import {schoolProfileSchema, SchoolProfileFormValues} from "../../schemas/SchoolProfileSchema.ts";
import {apiErrorMessage, apiFieldErrors} from "../../utils/apiError.ts";
import {compress} from "../../utils/Files.ts";
import {ConfigField, ErrorNotice, FormSkeleton} from "../academic/ConfigField.tsx";
import {HelpText} from "../academic/SchemeUi.tsx";
import {
    SCHOOL_PROFILE_KEY, SCHOOL_PROFILE_STEPS, shiftNames, STEP_FIELDS, stepOfField, toFormValues, toRequest,
} from "./schoolProfileModel.ts";
import {SchoolLogo} from "./SchoolLogo.tsx";
import {SchoolProfileInfo} from "./SchoolProfileSummary.tsx";

const service = SchoolProfileService.instance;
const fileService = PublicFileService.instance;
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

type SchoolProfileWizardProps = {
    open: boolean;
    onClose: VoidFunction;
    profile?: SchoolProfile;
    shifts: Shift[];
    shiftsPending: boolean;
    shiftsFailed: boolean;
    onRetryShifts: VoidFunction;
};

/** Pasos con campos con error, para marcarlos en el indicador. */
const invalidSteps = (errors: FieldErrors<SchoolProfileFormValues>) =>
    new Set(Object.keys(errors).map((field) => stepOfField(field)));

/** Edición del perfil del colegio por pasos en un panel lateral izquierdo, con resumen final. */
export const SchoolProfileWizard = ({open, onClose, profile, shifts, shiftsPending, shiftsFailed, onRetryShifts}: SchoolProfileWizardProps) => {
    const queryClient = useQueryClient();
    const fileInput = useRef<HTMLInputElement | null>(null);
    const [step, setStep] = useState(0);
    const [formError, setFormError] = useState<string | null>(null);
    const [uploading, setUploading] = useState(false);
    const [preview, setPreview] = useState<string | null>(null);

    const {register, handleSubmit, reset, setError, watch, setValue, trigger, getValues, formState: {errors, isDirty, isSubmitting}} =
        useForm<SchoolProfileFormValues>({resolver: yupResolver(schoolProfileSchema), defaultValues: toFormValues(profile)});

    // El formulario se reinicia solo al abrirse: una recarga del perfil en segundo plano no debe borrar lo escrito.
    const profileRef = useRef(profile);
    profileRef.current = profile;
    useEffect(() => {
        if (open) {
            reset(toFormValues(profileRef.current));
            setStep(0);
            setFormError(null);
            setPreview(null);
        }
    }, [open, reset]);

    const values = watch();
    const current = SCHOOL_PROFILE_STEPS[step];
    const isLast = step === SCHOOL_PROFILE_STEPS.length - 1;
    const invalid = invalidSteps(errors);
    const busy = isSubmitting || uploading;
    const shown = preview ?? values.logo;

    const toggleShift = (id: number) => {
        const selected = getValues("shiftIds");
        setValue("shiftIds", selected.includes(id) ? selected.filter((value) => value !== id) : [...selected, id], {shouldDirty: true});
    };

    const discard = () => {
        reset(toFormValues(profile));
        setPreview(null);
        setFormError(null);
    };

    const close = () => {
        if (busy) return;
        if (isDirty && !window.confirm("Hay cambios sin guardar. ¿Cerrar de todos modos?")) return;
        discard();
        onClose();
    };

    /** Avanza solo si los campos del paso actual son válidos. */
    const goTo = async (target: number) => {
        if (target > step && !(await trigger(STEP_FIELDS[current.key]))) return;
        setFormError(null);
        setStep(target);
    };

    const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file) return;
        if (!file.type.startsWith("image/")) {
            toast.error("Selecciona un archivo de imagen.");
            return;
        }
        if (file.size > MAX_IMAGE_BYTES) {
            toast.error("La imagen no puede pasar de 10 MB.");
            return;
        }
        setUploading(true);
        setPreview(URL.createObjectURL(file));
        try {
            const url = await fileService.upload(await compress(file));
            setValue("logo", url, {shouldDirty: true});
            toast.success("Logo cargado.");
        } catch (error) {
            setPreview(null);
            toast.error(apiErrorMessage(error, "No se pudo cargar el logo."));
        } finally {
            setUploading(false);
        }
    };

    const removeLogo = () => {
        setValue("logo", "", {shouldDirty: true});
        setPreview(null);
    };

    const save = handleSubmit(async (formValues) => {
        setFormError(null);
        try {
            const saved = await service.save(toRequest(formValues, profile));
            queryClient.setQueryData(SCHOOL_PROFILE_KEY, saved);
            reset(toFormValues(saved));
            toast.success("Perfil del colegio guardado.");
            onClose();
        } catch (error) {
            const fields = apiFieldErrors(error);
            const known = (["sigerdCode", "cartographyCode", "regional", "district", "directorName", "logo"] as const).filter((field) => fields[field]);
            known.forEach((field) => setError(field, {type: "server", message: fields[field]}));
            const failing = known.map(stepOfField).filter((key) => key !== undefined);
            if (failing.length > 0) setStep(SCHOOL_PROFILE_STEPS.findIndex((item) => item.key === failing[0]));
            else setFormError(apiErrorMessage(error, "No se pudo guardar el perfil del colegio."));
        }
    }, (failed) => {
        const first = SCHOOL_PROFILE_STEPS.findIndex((item) => invalidSteps(failed).has(item.key));
        if (first >= 0) setStep(first);
        setFormError("Revisa los campos marcados: hay datos que no son válidos.");
    });

    return (
        <LeftModal title="Editar perfil del colegio" isOpen={open} onClose={close} className="w-[560px]">
            <form noValidate className="flex min-h-0 flex-1 flex-col"
                  onSubmit={(event) => {event.preventDefault(); if (isLast) void save(); else void goTo(step + 1);}}>
                <Stepper className="mb-4" current={step} onSelect={(index) => void goTo(index)}
                         steps={SCHOOL_PROFILE_STEPS.map((item) => ({key: item.key, label: item.label, invalid: invalid.has(item.key)}))}/>
                <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pb-4 pe-1">
                    <div>
                        <h3 className="text-base font-semibold text-fg">{current.title}</h3>
                        <HelpText>{current.description}</HelpText>
                    </div>
                    {formError && <ErrorNotice>{formError}</ErrorNotice>}
                    <fieldset disabled={busy} className="min-w-0 space-y-4 border-0 p-0">
                        {current.key === "general" && (
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <ConfigField label="Código SIGERD" error={errors.sigerdCode?.message} hint="Entre 5 y 8 dígitos.">
                                    <input className="input input-sm w-full" inputMode="numeric" maxLength={8} autoComplete="off"
                                           placeholder="Ej: 04567" {...register("sigerdCode")}/>
                                </ConfigField>
                                <ConfigField label="Código de cartografía" error={errors.cartographyCode?.message}
                                             hint="Letras, números y guiones; máximo 20.">
                                    <input className="input input-sm w-full" maxLength={20} autoComplete="off"
                                           placeholder="Ej: 10-04-0123" {...register("cartographyCode")}/>
                                </ConfigField>
                                <ConfigField label="Director o directora" error={errors.directorName?.message} className="sm:col-span-2">
                                    <input className="input input-sm w-full" maxLength={120} autoComplete="off"
                                           placeholder="Nombre completo" {...register("directorName")}/>
                                </ConfigField>
                            </div>
                        )}

                        {current.key === "location" && (
                            <>
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                    <ConfigField label="Regional" error={errors.regional?.message}>
                                        <input className="input input-sm w-full" maxLength={40} autoComplete="off" placeholder="Ej: 10" {...register("regional")}/>
                                    </ConfigField>
                                    <ConfigField label="Distrito" error={errors.district?.message}>
                                        <input className="input input-sm w-full" maxLength={40} autoComplete="off" placeholder="Ej: 04" {...register("district")}/>
                                    </ConfigField>
                                    <ConfigField label="Sector" error={errors.sector?.message}>
                                        <select className="select select-sm w-full" {...register("sector")}>
                                            <option value="">Sin indicar</option>
                                            {Object.entries(SchoolSectorLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                                        </select>
                                    </ConfigField>
                                    <ConfigField label="Zona" error={errors.zone?.message}>
                                        <select className="select select-sm w-full" {...register("zone")}>
                                            <option value="">Sin indicar</option>
                                            {Object.entries(SchoolZoneLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                                        </select>
                                    </ConfigField>
                                </div>
                                <div>
                                    <p className="mb-1 text-xs font-semibold text-fg-secondary">Jornadas</p>
                                    {shiftsPending ? (
                                        <FormSkeleton rows={1}/>
                                    ) : shiftsFailed ? (
                                        <ErrorNotice onRetry={onRetryShifts}>No se pudieron cargar las jornadas.</ErrorNotice>
                                    ) : shifts.length === 0 ? (
                                        <p className="text-sm text-fg-secondary">No hay jornadas configuradas en el sistema.</p>
                                    ) : (
                                        <div role="group" aria-label="Jornadas del colegio" className="flex flex-wrap gap-x-6 gap-y-3">
                                            {shifts.map((shift) => (
                                                <label key={shift.id} className="flex items-center gap-2 text-sm text-fg">
                                                    <input type="checkbox" className="h-4 w-4" checked={values.shiftIds.includes(shift.id)}
                                                           onChange={() => toggleShift(shift.id)}/>
                                                    {shift.name}
                                                </label>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </>
                        )}

                        {current.key === "photo" && (
                            <div className="flex flex-col items-center gap-4 rounded-xl border border-line bg-surface-muted p-6 text-center">
                                <SchoolLogo src={shown} name={profile?.name} className="size-32" alt="Vista previa del logo"/>
                                <div className="space-y-1">
                                    <p className="text-sm font-semibold text-fg">{profile?.name ?? "Logo del colegio"}</p>
                                    <p className="text-xs text-fg-muted">Imagen cuadrada en PNG o JPG; se carga al elegirla y se guarda con el perfil.</p>
                                </div>
                                <div className="flex flex-wrap justify-center gap-2">
                                    <Button variant="secondary" size="sm" loading={uploading} leadingIcon="fa-upload" onClick={() => fileInput.current?.click()}>
                                        {uploading ? "Cargando..." : shown ? "Cambiar imagen" : "Subir imagen"}
                                    </Button>
                                    {shown && !uploading && (
                                        <Button variant="ghost" size="sm" leadingIcon="fa-trash" onClick={removeLogo}>Quitar imagen</Button>
                                    )}
                                </div>
                                <input ref={fileInput} type="file" accept="image/*" className="hidden" aria-label="Seleccionar imagen del logo"
                                       onChange={(event) => void handleFile(event)}/>
                                {errors.logo?.message && <p role="alert" className="text-xs text-red-600">{errors.logo.message}</p>}
                            </div>
                        )}

                        {current.key === "summary" && (
                            <div className="space-y-4">
                                <div className="flex items-center gap-4">
                                    <SchoolLogo src={shown} name={profile?.name} className="size-16"/>
                                    <p className="text-sm font-semibold text-fg">{profile?.name}</p>
                                </div>
                                <SchoolProfileInfo values={values} shifts={shiftNames(shifts, values.shiftIds)}/>
                                {!isDirty && <p className="text-xs text-fg-muted">No hay cambios por guardar.</p>}
                            </div>
                        )}
                    </fieldset>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3" style={{borderColor: "var(--border-soft)"}}>
                    <Button variant="secondary" size="sm" leadingIcon="fa-arrow-left" disabled={step === 0 || busy}
                            className={step === 0 ? "invisible" : undefined} onClick={() => void goTo(step - 1)}>Anterior</Button>
                    <div className="flex flex-wrap items-center justify-end gap-2">
                        {isDirty && (
                            <>
                                <Button variant="ghost" size="sm" disabled={busy} onClick={discard}>Descartar cambios</Button>
                                <Button size="sm" loading={isSubmitting} disabled={uploading} leadingIcon="fa-save" onClick={() => void save()}>
                                    {isSubmitting ? "Guardando..." : "Guardar"}
                                </Button>
                            </>
                        )}
                        {!isLast ? (
                            <Button variant={isDirty ? "secondary" : "primary"} size="sm" trailingIcon="fa-arrow-right" disabled={busy}
                                    onClick={() => void goTo(step + 1)}>Siguiente</Button>
                        ) : !isDirty && (
                            <Button variant="secondary" size="sm" onClick={close}>Cerrar</Button>
                        )}
                    </div>
                </div>
            </form>
        </LeftModal>
    );
};
