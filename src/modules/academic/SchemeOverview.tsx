import {Badge} from "../../components/ui/Badge.tsx";
import {IconButton} from "../../components/ui/Button.tsx";
import {DetailSection} from "../../components/ui/detail/DetailSection.tsx";
import {EvaluationScheme} from "../../domain/model/academic/EvaluationScheme.ts";
import {ORDINANCE} from "./evaluationSchemeConstants.ts";
import {SchemeSection} from "./schemeSections.ts";
import {toFormValues} from "./schemeFormModel.ts";
import {describeScheme, SchemeTabKey} from "./schemeSummary.ts";

type SchemeOverviewProps = {
    scheme: EvaluationScheme;
    sections: SchemeSection[];
    canEdit: boolean;
    onEdit: (section: SchemeTabKey) => void;
    /** Marca o desmarca la validación y la guarda de inmediato. */
    onValidate: (validated: boolean) => void;
    validating: boolean;
};

/** Cómo funciona hoy el esquema guardado, una tarjeta por sección, con «Editar» que abre el formulario de esa sección. */
export const SchemeOverview = ({scheme, sections, canEdit, onEdit, onValidate, validating}: SchemeOverviewProps) => {
    const lines = describeScheme(toFormValues(scheme));
    return (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {sections.map((section) => {
                const validation = section.key === "validation";
                const text = lines.find((line) => line.tab === section.key)?.text ?? [];
                return (
                    <DetailSection key={section.key} title={section.label} description={section.description}
                                   actions={validation ? <Badge tone={scheme.validated ? "success" : "warning"} dot>{scheme.validated ? "Validado" : "Sin validar"}</Badge> : (
                                       <IconButton icon={canEdit ? "fa-pen" : "fa-eye"} label={`${canEdit ? "Editar" : "Ver"} ${section.label.toLowerCase()}`}
                                                   variant="secondary" size="sm" onClick={() => onEdit(section.key)}/>
                                   )}>
                        {validation ? (
                            <label className="flex items-start gap-2 text-sm" style={{color: "var(--text-primary)"}}>
                                <input type="checkbox" className="mt-1 h-4 w-4" checked={Boolean(scheme.validated)} disabled={!canEdit || validating}
                                       onChange={(event) => onValidate(event.target.checked)}/>
                                <span>
                                    Confirmo que estos valores fueron revisados con la {ORDINANCE}.
                                    <span className="block text-xs" style={{color: "var(--text-tertiary)"}}>
                                        {canEdit ? "Se guarda al marcarla." : "Solo lectura: tu rol no puede cambiarlo."}
                                    </span>
                                </span>
                            </label>
                        ) : (
                            <div className="space-y-1.5 text-sm" style={{color: "var(--text-secondary)"}}>
                                {text.map((line) => <p key={line}>{line}</p>)}
                            </div>
                        )}
                    </DetailSection>
                );
            })}
        </div>
    );
};
