import {useState} from "react";
import {useQuery} from "@tanstack/react-query";

import {Badge} from "../../components/ui/Badge.tsx";
import {PageHeader} from "../../components/ui/layout/PageHeader.tsx";
import {EmptyState} from "../../components/ui/feedback/EmptyState.tsx";
import {SurfaceCard} from "../../components/ui/surfaces/SurfaceCard.tsx";
import {Tabs} from "../../components/ui/Tabs.tsx";
import {useAuthContext} from "../../contexts/AuthContext.tsx";
import {EducationLevelCode} from "../../domain/model/academic/Academic.ts";
import {AuthorityKey} from "../../domain/model/user/authorities.ts";
import {EvaluationSchemeService} from "../../services/academic/EvaluationSchemeService.ts";
import {apiErrorMessage} from "../../utils/apiError.ts";
import {ErrorNotice, FormSkeleton} from "./ConfigField.tsx";
import {EvaluationSchemeForm} from "./EvaluationSchemeForm.tsx";
import {EVALUATION_SCHEMES_KEY} from "./evaluationSchemeConstants.ts";

const service = EvaluationSchemeService.instance;

const LEVEL_ICON: Record<EducationLevelCode, string> = {
    INITIAL: "fa-baby", PRIMARY: "fa-pencil", SECONDARY: "fa-school", TECHNICAL: "fa-screwdriver-wrench",
};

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
                            description="Los esquemas se crean con los niveles educativos del colegio."/>
            ) : (
                <Tabs value={String(scheme.id)} onValueChange={(value) => setSelectedId(Number(value))}>
                    <Tabs.List aria-label="Nivel educativo">
                        {schemes.map((item) => (
                            <Tabs.Trigger key={item.id} value={String(item.id)}
                                          icon={LEVEL_ICON[item.educationLevel.code] ?? "fa-layer-group"}>
                                {item.educationLevel.name}
                                {!item.validated && (
                                    <small className="rounded-full bg-surface px-1.5 py-0.5 text-2xs font-semibold text-fg-muted">
                                        Sin validar
                                    </small>
                                )}
                            </Tabs.Trigger>
                        ))}
                    </Tabs.List>

                    {schemes.map((item) => (
                        <Tabs.Content key={item.id} value={String(item.id)} className="space-y-4">
                            <div className="flex flex-wrap items-center gap-3">
                                <h2 className="text-xl font-bold" style={{color: "var(--text-primary)"}}>Esquema de {item.educationLevel.name}</h2>
                                <Badge tone={item.validated ? "success" : "warning"} dot>{item.validated ? "Validado" : "Sin validar"}</Badge>
                            </div>
                            <EvaluationSchemeForm scheme={item} canEdit={canEdit}/>
                        </Tabs.Content>
                    ))}
                </Tabs>
            )}
        </div>
    );
};
