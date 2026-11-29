import {useEffect, useState} from "react";
import {useForm} from "react-hook-form";
import {yupResolver} from "@hookform/resolvers/yup";
import {useQuery, useQueryClient} from "@tanstack/react-query";
import {toast} from "react-toastify";

import {PageHeader} from "../../components/ui/layout/PageHeader.tsx";
import {SurfaceCard} from "../../components/ui/surfaces/SurfaceCard.tsx";
import {useAuthContext} from "../../contexts/AuthContext.tsx";
import {AuthorityKey} from "../../domain/model/user/authorities.ts";
import {
    SchoolProfile,
    SchoolProfileRequest,
    SchoolSectorLabel,
    SchoolZoneLabel,
} from "../../domain/model/organization/SchoolProfile.ts";
import {SchoolProfileService} from "../../services/organization/SchoolProfileService.ts";
import {schoolProfileSchema, SchoolProfileFormValues} from "../../schemas/SchoolProfileSchema.ts";
import {apiErrorMessage, apiFieldErrors} from "../../utils/apiError.ts";
import {useShifts} from "../academic/useAcademicCatalog.ts";
import {ConfigField, ErrorNotice, FormSkeleton} from "../academic/ConfigField.tsx";

const service = SchoolProfileService.instance;
const PROFILE_KEY = ["school-profile"] as const;

const toFormValues = (profile?: SchoolProfile): SchoolProfileFormValues => ({
    sigerdCode: profile?.sigerdCode ?? "",
    cartographyCode: profile?.cartographyCode ?? "",
    regional: profile?.regional ?? "",
    district: profile?.district ?? "",
    sector: profile?.sector ?? "",
    zone: profile?.zone ?? "",
    directorName: profile?.directorName ?? "",
    shiftIds: (profile?.shifts ?? []).map((shift) => shift.id),
});

export const SchoolProfilePage = () => {
    const {hasAuthority} = useAuthContext();
    const canEdit = hasAuthority(AuthorityKey.SCHOOL_PROFILE_EDIT);
    const queryClient = useQueryClient();
    const [formError, setFormError] = useState<string | null>(null);

    const profileQuery = useQuery({
        queryKey: PROFILE_KEY,
        queryFn: ({signal}) => service.withSignal(signal).current(),
        meta: {silent: true},
    });
    const shiftsQuery = useShifts();
    const profile = profileQuery.data;

    const {register, handleSubmit, reset, setError, watch, setValue, formState: {errors, isDirty, isSubmitting}} =
        useForm<SchoolProfileFormValues>({
            resolver: yupResolver(schoolProfileSchema),
            defaultValues: toFormValues(),
        });

    useEffect(() => {
        if (profile) reset(toFormValues(profile));
    }, [profile, reset]);

    const selectedShifts = watch("shiftIds");
    const toggleShift = (id: number) => {
        const next = selectedShifts.includes(id) ? selectedShifts.filter((value) => value !== id) : [...selectedShifts, id];
        setValue("shiftIds", next, {shouldDirty: true});
    };

    const submit = handleSubmit(async (values) => {
        setFormError(null);
        const request: SchoolProfileRequest = {
            ...values,
            sector: values.sector || null,
            zone: values.zone || null,
        };
        try {
            const saved = await service.save(request);
            queryClient.setQueryData(PROFILE_KEY, saved);
            reset(toFormValues(saved));
            toast.success("Perfil del colegio guardado.");
        } catch (error) {
            const fields = apiFieldErrors(error);
            const known = (["sigerdCode", "cartographyCode", "regional", "district", "directorName"] as const).filter((field) => fields[field]);
            known.forEach((field) => setError(field, {type: "server", message: fields[field]}));
            if (known.length === 0) setFormError(apiErrorMessage(error, "No se pudo guardar el perfil del colegio."));
        }
    });

    const shifts = shiftsQuery.data ?? [];

    return (
        <div className="space-y-6">
            <PageHeader
                eyebrow="Configuración académica"
                title="Perfil del colegio"
                description="Datos oficiales del centro educativo: código SIGERD, ubicación administrativa, director y jornadas en las que opera."
            />

            {profileQuery.isPending ? (
                <SurfaceCard title="Datos del centro"><FormSkeleton rows={5}/></SurfaceCard>
            ) : profileQuery.isError ? (
                <ErrorNotice onRetry={() => void profileQuery.refetch()}>
                    {apiErrorMessage(profileQuery.error, "No se pudo cargar el perfil del colegio.")}
                </ErrorNotice>
            ) : (
                <form onSubmit={(event) => void submit(event)} noValidate className="space-y-6">
                    {!profile?.id && (
                        <div role="status" className="rounded-xl border px-4 py-3 text-sm"
                             style={{borderColor: "var(--border-soft)", background: "var(--surface-muted)", color: "var(--text-secondary)"}}>
                            <i className="fa fa-circle-info me-2" aria-hidden="true"/>
                            {canEdit
                                ? "Aún no se ha completado el perfil del colegio. Llena los datos que conozcas y guarda."
                                : "Aún no se ha completado el perfil del colegio."}
                        </div>
                    )}
                    {formError && <ErrorNotice>{formError}</ErrorNotice>}

                    <fieldset disabled={!canEdit || isSubmitting} className="space-y-6 border-0 p-0">
                        <SurfaceCard title="Identificación" description="Códigos con los que el Ministerio de Educación reconoce al centro.">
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
                        </SurfaceCard>

                        <SurfaceCard title="Ubicación administrativa" description="Regional, distrito, sector y zona del centro.">
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <ConfigField label="Regional" error={errors.regional?.message}>
                                    <input className="input input-sm w-full" maxLength={40} autoComplete="off"
                                           placeholder="Ej: 10" {...register("regional")}/>
                                </ConfigField>
                                <ConfigField label="Distrito" error={errors.district?.message}>
                                    <input className="input input-sm w-full" maxLength={40} autoComplete="off"
                                           placeholder="Ej: 04" {...register("district")}/>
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
                        </SurfaceCard>

                        <SurfaceCard title="Jornadas" description="Jornadas en las que opera el colegio.">
                            {shiftsQuery.isPending ? (
                                <FormSkeleton rows={1}/>
                            ) : shiftsQuery.isError ? (
                                <ErrorNotice onRetry={() => void shiftsQuery.refetch()}>No se pudieron cargar las jornadas.</ErrorNotice>
                            ) : shifts.length === 0 ? (
                                <p className="text-sm" style={{color: "var(--text-secondary)"}}>No hay jornadas configuradas en el sistema.</p>
                            ) : (
                                <div role="group" aria-label="Jornadas del colegio" className="flex flex-wrap gap-x-6 gap-y-3">
                                    {shifts.map((shift) => (
                                        <label key={shift.id} className="flex items-center gap-2 text-sm" style={{color: "var(--text-primary)"}}>
                                            <input type="checkbox" className="h-4 w-4" checked={selectedShifts.includes(shift.id)}
                                                   onChange={() => toggleShift(shift.id)}/>
                                            {shift.name}
                                        </label>
                                    ))}
                                </div>
                            )}
                        </SurfaceCard>
                    </fieldset>

                    {canEdit ? (
                        <div className="flex items-center justify-end gap-2">
                            <button type="button" className="btn btn-sm" disabled={!isDirty || isSubmitting}
                                    onClick={() => {reset(toFormValues(profile)); setFormError(null);}}>
                                Descartar cambios
                            </button>
                            <button type="submit" className="btn btn-sm btn-primary" disabled={!isDirty || isSubmitting}>
                                {isSubmitting ? "Guardando..." : "Guardar"}
                                <i className={`fa ${isSubmitting ? "fa-spinner fa-spin" : "fa-save"} ms-2`} aria-hidden="true"/>
                            </button>
                        </div>
                    ) : (
                        <p className="text-xs" style={{color: "var(--text-tertiary)"}}>
                            Solo lectura: tu rol no tiene permiso para editar el perfil del colegio.
                        </p>
                    )}
                </form>
            )}
        </div>
    );
};
