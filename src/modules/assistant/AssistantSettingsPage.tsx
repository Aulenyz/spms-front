import {useEffect, useState} from "react";
import {useForm} from "react-hook-form";
import {yupResolver} from "@hookform/resolvers/yup";
import {useQuery, useQueryClient} from "@tanstack/react-query";
import {toast} from "react-toastify";

import {PageHeader} from "../../components/ui/layout/PageHeader.tsx";
import {SurfaceCard} from "../../components/ui/surfaces/SurfaceCard.tsx";
import {AssistantService, AssistantSettings, AssistantUsage} from "../../services/assistant/AssistantService.ts";
import {assistantSettingsSchema, AssistantSettingsFormValues} from "../../schemas/AssistantSettingsSchema.ts";
import {apiErrorMessage} from "../../utils/apiError.ts";
import {ConfigField, ErrorNotice, FormSkeleton} from "../academic/ConfigField.tsx";
import {resetTimeLabel} from "./aiErrors.ts";
import {ASSISTANT_STATUS_KEY, useAssistantStatus} from "./useAiAssistant.ts";

const service = AssistantService.instance;
const SETTINGS_KEY = ["assistant", "settings"] as const;
const USAGE_KEY = ["assistant", "usage"] as const;

const FEATURE_LABELS: Record<string, string> = {
    CHAT: "Chat del asistente",
    DESCRIBE: "Descripciones sugeridas",
    PAYMENT_NOTE: "Notas de recibo",
};

const number = new Intl.NumberFormat("es-DO");

const toFormValues = (settings: AssistantSettings): AssistantSettingsFormValues => ({
    enabled: settings.enabled,
    organizationDailyLimit: settings.organizationDailyLimit,
    userDailyLimit: settings.userDailyLimit,
});

const UsageBar = ({label, calls, limit}: { label: string; calls: number; limit: number }) => {
    const percent = limit > 0 ? Math.min(100, Math.round((calls / limit) * 100)) : 0;
    const full = limit > 0 && calls >= limit;
    return (
        <div>
            <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
                <span style={{color: "var(--text-secondary)"}}>{label}</span>
                <strong style={{color: full ? "var(--danger)" : "var(--text-primary)"}}>
                    {number.format(calls)} de {number.format(limit)}{full && " (límite alcanzado)"}
                </strong>
            </div>
            <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={limit} aria-valuenow={Math.min(calls, limit)}
                 className="h-2 w-full overflow-hidden rounded-full" style={{background: "var(--surface-muted)"}}>
                <div className="h-full rounded-full" style={{width: `${percent}%`, background: full ? "var(--danger)" : "var(--accent)"}}/>
            </div>
        </div>
    );
};

const UsagePanel = ({usage}: { usage: AssistantUsage }) => {
    const features = Object.entries(usage.month.byFeature ?? {}).sort(([, a], [, b]) => b - a);
    const reset = resetTimeLabel(usage.today.resetsAt);
    return (
        <div className="space-y-6">
            <div className="space-y-4">
                <UsageBar label="Hoy: organización" calls={usage.today.organizationCalls} limit={usage.today.organizationLimit}/>
                <UsageBar label="Hoy: tu usuario" calls={usage.today.userCalls} limit={usage.today.userLimit}/>
                {reset && <p className="text-xs" style={{color: "var(--text-tertiary)"}}>El conteo diario se reinicia {reset}.</p>}
            </div>
            <div>
                <h3 className="mb-2 text-sm font-semibold" style={{color: "var(--text-primary)"}}>
                    Este mes: {number.format(usage.month.calls)} {usage.month.calls === 1 ? "llamada" : "llamadas"}
                </h3>
                {features.length === 0 ? (
                    <p className="text-sm" style={{color: "var(--text-secondary)"}}>Aún no se ha usado la IA este mes.</p>
                ) : (
                    <table className="table-shell">
                        <thead><tr><th scope="col">Función</th><th scope="col" className="text-right">Llamadas</th></tr></thead>
                        <tbody>
                        {features.map(([feature, calls]) => (
                            <tr key={feature}><td>{FEATURE_LABELS[feature] ?? feature}</td><td className="text-right">{number.format(calls)}</td></tr>
                        ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
};

export const AssistantSettingsPage = () => {
    const queryClient = useQueryClient();
    const [formError, setFormError] = useState<string | null>(null);

    const settingsQuery = useQuery({
        queryKey: SETTINGS_KEY,
        queryFn: ({signal}) => service.withSignal(signal).settings(),
        meta: {silent: true},
    });
    const usageQuery = useQuery({
        queryKey: USAGE_KEY,
        queryFn: ({signal}) => service.withSignal(signal).usage(),
        meta: {silent: true},
    });
    const statusQuery = useAssistantStatus();
    const settings = settingsQuery.data;

    const {register, handleSubmit, reset, formState: {errors, isDirty, isSubmitting}} = useForm<AssistantSettingsFormValues>({
        resolver: yupResolver(assistantSettingsSchema),
        context: {maxDailyLimit: settings?.maxDailyLimit},
        defaultValues: {enabled: false, organizationDailyLimit: 1, userDailyLimit: 1},
    });

    useEffect(() => {
        if (settings) reset(toFormValues(settings));
    }, [settings, reset]);

    const submit = handleSubmit(async (values) => {
        setFormError(null);
        try {
            const saved = await service.updateSettings(values);
            queryClient.setQueryData(SETTINGS_KEY, saved);
            reset(toFormValues(saved));
            // El resto de la app (chat y botones "Sugerir") y los contadores se ponen al día.
            void queryClient.invalidateQueries({queryKey: ASSISTANT_STATUS_KEY});
            void queryClient.invalidateQueries({queryKey: USAGE_KEY});
            toast.success("Ajustes del asistente guardados.");
        } catch (error) {
            setFormError(apiErrorMessage(error, "No se pudieron guardar los ajustes del asistente."));
        }
    });

    // /assistant/status devuelve enabled:false tanto con el interruptor apagado como sin proveedor: se distingue con los ajustes.
    const noProvider = Boolean(settings?.enabled) && statusQuery.isSuccess && !statusQuery.data.enabled;
    const switchedOff = settings != null && !settings.enabled;

    return (
        <div className="space-y-6">
            <PageHeader
                eyebrow="Configuración del sistema"
                title="Asistente de IA"
                description="Activa o apaga el asistente de tu organización, define cuántas llamadas se permiten por día y revisa el uso."
            />

            {settingsQuery.isPending ? (
                <SurfaceCard title="Ajustes"><FormSkeleton rows={3}/></SurfaceCard>
            ) : settingsQuery.isError ? (
                <ErrorNotice onRetry={() => void settingsQuery.refetch()}>
                    {apiErrorMessage(settingsQuery.error, "No se pudieron cargar los ajustes del asistente.")}
                </ErrorNotice>
            ) : (
                <form onSubmit={(event) => void submit(event)} noValidate className="space-y-6">
                    {switchedOff && (
                        <div role="status" className="rounded-xl border px-4 py-3 text-sm"
                             style={{borderColor: "var(--border-soft)", background: "var(--surface-muted)", color: "var(--text-secondary)"}}>
                            <strong style={{color: "var(--text-primary)"}}><i className="fa fa-power-off me-2" aria-hidden="true"/>El asistente está apagado</strong>
                            <p className="mt-1">Nadie de la organización puede usar el chat ni los botones de sugerencia hasta que lo actives.</p>
                        </div>
                    )}
                    {noProvider && (
                        <div role="status" className="rounded-xl border px-4 py-3 text-sm"
                             style={{borderColor: "var(--warning)", background: "var(--warning-soft)", color: "var(--text-primary)"}}>
                            <strong><i className="fa fa-triangle-exclamation me-2" aria-hidden="true"/>No hay un proveedor de IA configurado</strong>
                            <p className="mt-1" style={{color: "var(--text-secondary)"}}>
                                El asistente está activado, pero el sistema no tiene un proveedor de IA disponible, así que no funcionará.
                                Contacta al soporte para configurarlo.
                            </p>
                        </div>
                    )}
                    {formError && <ErrorNotice>{formError}</ErrorNotice>}

                    <SurfaceCard title="Ajustes" description="Los límites cuentan llamadas a la IA por día (chat, descripciones sugeridas y notas de recibo).">
                        <fieldset disabled={isSubmitting} className="space-y-5 border-0 p-0">
                            <label className="flex items-start gap-3 text-sm" style={{color: "var(--text-primary)"}}>
                                <input type="checkbox" role="switch" className="mt-1 h-4 w-4" {...register("enabled")}/>
                                <span>
                                    <strong>Asistente de IA activado</strong>
                                    <span className="block text-xs" style={{color: "var(--text-tertiary)"}}>
                                        Al apagarlo se oculta el chat y los botones de sugerencia en toda la organización.
                                    </span>
                                </span>
                            </label>
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <ConfigField label="Límite diario de la organización" required error={errors.organizationDailyLimit?.message}
                                             hint={`Entre 1 y ${number.format(settings?.maxDailyLimit ?? 0)} llamadas por día.`}>
                                    <input type="number" inputMode="numeric" min={1} max={settings?.maxDailyLimit} step={1}
                                           className="input input-sm w-full" {...register("organizationDailyLimit")}/>
                                </ConfigField>
                                <ConfigField label="Límite diario por usuario" required error={errors.userDailyLimit?.message}
                                             hint="Llamadas por día que puede hacer cada persona.">
                                    <input type="number" inputMode="numeric" min={1} max={settings?.maxDailyLimit} step={1}
                                           className="input input-sm w-full" {...register("userDailyLimit")}/>
                                </ConfigField>
                            </div>
                        </fieldset>
                        <div className="mt-5 flex items-center justify-end gap-2">
                            <button type="button" className="btn btn-sm" disabled={!isDirty || isSubmitting}
                                    onClick={() => {reset(toFormValues(settings!)); setFormError(null);}}>
                                Descartar cambios
                            </button>
                            <button type="submit" className="btn btn-sm btn-primary" disabled={!isDirty || isSubmitting}>
                                {isSubmitting ? "Guardando..." : "Guardar"}
                                <i className={`fa ${isSubmitting ? "fa-spinner fa-spin" : "fa-save"} ms-2`} aria-hidden="true"/>
                            </button>
                        </div>
                    </SurfaceCard>
                </form>
            )}

            <SurfaceCard title="Uso" description="Llamadas a la IA de hoy y del mes. No se guarda el texto de ninguna consulta."
                         actions={<button type="button" className="btn btn-sm" onClick={() => void usageQuery.refetch()} disabled={usageQuery.isFetching}>
                             <i className={`fa fa-rotate-right me-2 ${usageQuery.isFetching ? "fa-spin" : ""}`} aria-hidden="true"/>Actualizar
                         </button>}>
                {usageQuery.isPending ? (
                    <FormSkeleton rows={2}/>
                ) : usageQuery.isError ? (
                    <ErrorNotice onRetry={() => void usageQuery.refetch()}>
                        {apiErrorMessage(usageQuery.error, "No se pudo cargar el uso del asistente.")}
                    </ErrorNotice>
                ) : (
                    <UsagePanel usage={usageQuery.data}/>
                )}
            </SurfaceCard>
        </div>
    );
};
