import {useCallback, useRef, useState} from "react";
import {useQuery} from "@tanstack/react-query";

import {PageHeader} from "../../components/ui/layout/PageHeader.tsx";
import {EmptyState} from "../../components/ui/feedback/EmptyState.tsx";
import {SurfaceCard} from "../../components/ui/surfaces/SurfaceCard.tsx";
import {useAuthContext} from "../../contexts/AuthContext.tsx";
import {AuthorityKey} from "../../domain/model/user/authorities.ts";
import {EvaluationSchemeService} from "../../services/academic/EvaluationSchemeService.ts";
import {apiErrorMessage} from "../../utils/apiError.ts";
import {ErrorNotice, FormSkeleton} from "./ConfigField.tsx";
import {EvaluationSchemeForm} from "./EvaluationSchemeForm.tsx";
import {EVALUATION_SCHEMES_KEY, ORDINANCE} from "./evaluationSchemeConstants.ts";

const service = EvaluationSchemeService.instance;

export const EvaluationSchemesPage = () => {
    const {hasAuthority} = useAuthContext();
    const canEdit = hasAuthority(AuthorityKey.ACADEMIC_CONFIGURATION_EDIT);
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const dirty = useRef(false);
    const trackDirty = useCallback((value: boolean) => {dirty.current = value;}, []);

    const query = useQuery({
        queryKey: EVALUATION_SCHEMES_KEY,
        queryFn: ({signal}) => service.withSignal(signal).list(),
        meta: {silent: true},
    });
    const schemes = query.data ?? [];
    const scheme = schemes.find((item) => item.id === selectedId) ?? schemes[0];

    const selectLevel = (id: number) => {
        if (id === scheme?.id) return;
        if (dirty.current && !window.confirm("Hay cambios sin guardar en este nivel. ¿Cambiar de nivel y descartarlos?")) return;
        setSelectedId(id);
    };

    return (
        <div className="space-y-6">
            <PageHeader
                eyebrow="Configuración académica"
                title="Esquemas de evaluación"
                description="Las reglas con las que se califica, se recupera y se promueve a los estudiantes. Cada nivel educativo tiene su propio esquema."
            />

            {query.isPending ? (
                <SurfaceCard title="Esquema"><FormSkeleton rows={5}/></SurfaceCard>
            ) : query.isError ? (
                <ErrorNotice onRetry={() => void query.refetch()}>
                    {apiErrorMessage(query.error, "No se pudieron cargar los esquemas de evaluación.")}
                </ErrorNotice>
            ) : !scheme ? (
                <EmptyState icon="fa-scale-unbalanced" title="No hay esquemas de evaluación"
                            description="Los esquemas se crean con los niveles educativos de la organización."/>
            ) : (
                <>
                    <div className="space-y-2">
                        <p className="text-xs font-semibold uppercase tracking-[0.06em]" style={{color: "var(--text-tertiary)"}}>
                            1. Elige el nivel educativo
                        </p>
                        <div role="group" aria-label="Nivel educativo" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            {schemes.map((item) => {
                                const active = item.id === scheme.id;
                                return (
                                    <button key={item.id} type="button" aria-pressed={active} onClick={() => selectLevel(item.id)}
                                            className="flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition"
                                            style={{
                                                borderColor: active ? "var(--accent)" : "var(--border-soft)",
                                                background: active ? "var(--accent-soft)" : "var(--surface)",
                                            }}>
                                        <span className="text-sm font-semibold" style={{color: active ? "var(--accent)" : "var(--text-primary)"}}>
                                            {item.educationLevel.name}
                                        </span>
                                        <span className={`billing-pill ${item.validated ? "billing-pill-success" : "billing-pill-warning"}`}>
                                            {item.validated ? "Validado" : "Sin validar"}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {!scheme.validated && (
                        <div role="status" className="rounded-xl border px-4 py-3 text-sm"
                             style={{borderColor: "var(--warning)", background: "var(--warning-soft, var(--surface-muted))", color: "var(--text-primary)"}}>
                            <strong><i className="fa fa-triangle-exclamation me-2" aria-hidden="true"/>Sin validar con la {ORDINANCE}</strong>
                            <p className="mt-1" style={{color: "var(--text-secondary)"}}>
                                Estos valores son un punto de partida. Revísalos con la normativa vigente de tu centro
                                {canEdit ? " y confírmalo en la pestaña Resumen al guardar." : "."}
                            </p>
                        </div>
                    )}

                    <div className="space-y-2">
                        <p className="text-xs font-semibold uppercase tracking-[0.06em]" style={{color: "var(--text-tertiary)"}}>
                            2. Revisa o cambia las reglas de {scheme.educationLevel.name}
                        </p>
                        <EvaluationSchemeForm key={scheme.id} scheme={scheme} canEdit={canEdit} onDirtyChange={trackDirty}/>
                    </div>
                </>
            )}
        </div>
    );
};
