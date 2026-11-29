import {useState} from "react";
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

    const query = useQuery({
        queryKey: EVALUATION_SCHEMES_KEY,
        queryFn: ({signal}) => service.withSignal(signal).list(),
        meta: {silent: true},
    });
    const schemes = query.data ?? [];
    const scheme = schemes.find((item) => item.id === selectedId) ?? schemes[0];

    return (
        <div className="space-y-6">
            <PageHeader
                eyebrow="Configuración académica"
                title="Esquemas de evaluación"
                description="Cómo se califica en cada nivel: escala, redondeo, pesos, recuperación, asistencia y repitencia."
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
                    <div role="tablist" aria-label="Nivel educativo" className="flex flex-wrap gap-2">
                        {schemes.map((item) => {
                            const active = item.id === scheme.id;
                            return (
                                <button key={item.id} type="button" role="tab" id={`scheme-tab-${item.id}`} aria-selected={active}
                                        aria-controls="scheme-panel"
                                        className={`btn btn-sm ${active ? "btn-primary" : ""}`} onClick={() => setSelectedId(item.id)}>
                                    {item.educationLevel.name}
                                    {!item.validated && <i className="fa fa-triangle-exclamation ms-2" title="No validado" aria-label="No validado"/>}
                                </button>
                            );
                        })}
                    </div>

                    <div role="tabpanel" id="scheme-panel" aria-labelledby={`scheme-tab-${scheme.id}`} className="space-y-6">
                        {!scheme.validated && (
                            <div role="status" className="rounded-xl border px-4 py-3 text-sm"
                                 style={{borderColor: "var(--warning)", background: "var(--warning-soft, var(--surface-muted))", color: "var(--text-primary)"}}>
                                <strong><i className="fa fa-triangle-exclamation me-2" aria-hidden="true"/>No validado con la {ORDINANCE}</strong>
                                <p className="mt-1" style={{color: "var(--text-secondary)"}}>
                                    Estos valores son un punto de partida. Revísalos con la normativa vigente de tu centro
                                    {canEdit ? " y marca la casilla de validación al guardar." : "."}
                                </p>
                            </div>
                        )}
                        <EvaluationSchemeForm key={scheme.id} scheme={scheme} canEdit={canEdit}/>
                    </div>
                </>
            )}
        </div>
    );
};
