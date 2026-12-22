import {useFormContext, useWatch} from "react-hook-form";

import {DetailSection} from "../../components/ui/detail/DetailSection.tsx";
import {EvaluationSchemeFormValues} from "../../schemas/EvaluationSchemeSchema.ts";
import {TabIntro} from "./SchemeUi.tsx";
import {describeScheme, SchemeTabKey} from "./schemeSummary.ts";
import {ORDINANCE} from "./evaluationSchemeConstants.ts";

type SchemeSummaryTabProps = {
    levelName: string;
    savedValidated: boolean;
    canEdit: boolean;
    /** Bloquea la casilla de validación (solo lectura o guardando). */
    disabled: boolean;
    onGoTo: (tab: SchemeTabKey) => void;
};

export const SchemeSummaryTab = ({levelName, savedValidated, canEdit, disabled, onGoTo}: SchemeSummaryTabProps) => {
    const {register, control} = useFormContext<EvaluationSchemeFormValues>();
    const values = useWatch({control}) as EvaluationSchemeFormValues;
    const lines = describeScheme(values);

    return (
        <div className="space-y-4">
            <TabIntro icon="fa-circle-info" title="¿Qué es un esquema de evaluación?">
                Es el conjunto de reglas con las que se califica, se recupera y se promueve a los estudiantes de un nivel educativo.
                Cada nivel tiene el suyo. Aquí ves cómo funciona el de {levelName}; para cambiar algo, entra a la pestaña correspondiente.
            </TabIntro>

            <DetailSection title={`Así funciona la evaluación en ${levelName}`} description="Se actualiza mientras editas, antes de guardar.">
                <ul className="divide-y" style={{borderColor: "var(--border-soft)"}}>
                    {lines.map((line) => (
                        <li key={line.tab} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:gap-4">
                            <div className="flex items-center gap-2 text-sm font-semibold sm:w-48 sm:shrink-0" style={{color: "var(--text-primary)"}}>
                                <i className={`fa ${line.icon} w-4 text-center`} style={{color: "var(--accent)"}} aria-hidden="true"/>
                                {line.title}
                            </div>
                            <div className="min-w-0 flex-1 space-y-1 text-sm" style={{color: "var(--text-secondary)"}}>
                                {line.text.map((text) => <p key={text}>{text}</p>)}
                            </div>
                            <button type="button" className="btn btn-xs self-start" onClick={() => onGoTo(line.tab)}>
                                {canEdit ? "Editar" : "Ver"}<i className="fa fa-arrow-right ms-2" aria-hidden="true"/>
                            </button>
                        </li>
                    ))}
                </ul>
            </DetailSection>

            <DetailSection title="Validación"
                           description={`Estos valores son un punto de partida y deben coincidir con la normativa vigente (${ORDINANCE}).`}
                           actions={
                               <span className={`billing-pill ${savedValidated ? "billing-pill-success" : "billing-pill-warning"}`}>
                                   {savedValidated ? "Validado" : "Sin validar"}
                               </span>
                           }>
                <fieldset disabled={disabled} className="min-w-0 border-0 p-0">
                    <label className="flex items-start gap-2 text-sm" style={{color: "var(--text-primary)"}}>
                        <input type="checkbox" className="mt-1 h-4 w-4" {...register("validated")}/>
                        <span>
                            Confirmo que estos valores fueron revisados con la {ORDINANCE}.
                            <span className="block text-xs" style={{color: "var(--text-tertiary)"}}>
                                Al guardar con la casilla marcada, el esquema deja de mostrarse como sin validar.
                            </span>
                        </span>
                    </label>
                </fieldset>
            </DetailSection>
        </div>
    );
};
