import {useCallback, useRef, useState} from "react";
import {useQuery} from "@tanstack/react-query";
import clsx from "clsx";

import {Badge} from "../../components/ui/Badge.tsx";
import {PageHeader} from "../../components/ui/layout/PageHeader.tsx";
import {EmptyState} from "../../components/ui/feedback/EmptyState.tsx";
import {SurfaceCard} from "../../components/ui/surfaces/SurfaceCard.tsx";
import {useAuthContext} from "../../contexts/AuthContext.tsx";
import {EducationLevelCode} from "../../domain/model/academic/Academic.ts";
import {AuthorityKey} from "../../domain/model/user/authorities.ts";
import {EvaluationSchemeService} from "../../services/academic/EvaluationSchemeService.ts";
import {apiErrorMessage} from "../../utils/apiError.ts";
import {ErrorNotice, FormSkeleton} from "./ConfigField.tsx";
import {EvaluationSchemeForm} from "./EvaluationSchemeForm.tsx";
import {EVALUATION_SCHEMES_KEY, ORDINANCE} from "./evaluationSchemeConstants.ts";

const service = EvaluationSchemeService.instance;

const LEVEL_ICON: Record<EducationLevelCode, string> = {
    INITIAL: "fa-baby", PRIMARY: "fa-pencil", SECONDARY: "fa-school", TECHNICAL: "fa-screwdriver-wrench",
};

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
                description="Las reglas con las que se califica, se recupera y se promueve a los estudiantes. Cada nivel educativo tiene las suyas."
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
                    <nav className="section-tabs w-fit max-w-full overflow-x-auto" role="tablist" aria-label="Nivel educativo">
                        {schemes.map((item) => {
                            const active = item.id === scheme.id;
                            return (
                                <button key={item.id} type="button" role="tab" id={`level-tab-${item.id}`} aria-selected={active}
                                        aria-controls="level-panel" onClick={() => selectLevel(item.id)}
                                        className={clsx("section-tab", active && "section-tab-active")}>
                                    <i className={`fa ${LEVEL_ICON[item.educationLevel.code] ?? "fa-layer-group"}`} aria-hidden="true"/>
                                    <span>{item.educationLevel.name}</span>
                                    {!item.validated && <small>Sin validar</small>}
                                </button>
                            );
                        })}
                    </nav>

                    <div role="tabpanel" id="level-panel" aria-labelledby={`level-tab-${scheme.id}`} className="space-y-4">
                        <div className="flex flex-wrap items-center gap-3">
                            <h2 className="text-xl font-bold" style={{color: "var(--text-primary)"}}>Esquema de {scheme.educationLevel.name}</h2>
                            <Badge tone={scheme.validated ? "success" : "warning"} dot>{scheme.validated ? "Validado" : "Sin validar"}</Badge>
                        </div>
                        {!scheme.validated && (
                            <p className="text-sm" style={{color: "var(--text-secondary)"}}>
                                Estos valores son un punto de partida: revísalos con la {ORDINANCE}
                                {canEdit ? " y confírmalo en la sección Resumen al guardar." : "."}
                            </p>
                        )}
                        <EvaluationSchemeForm key={scheme.id} scheme={scheme} canEdit={canEdit} onDirtyChange={trackDirty}/>
                    </div>
                </>
            )}
        </div>
    );
};
