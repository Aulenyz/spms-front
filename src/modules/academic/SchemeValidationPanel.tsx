import {useFormContext} from "react-hook-form";

import {Badge} from "../../components/ui/Badge.tsx";
import {DetailSection} from "../../components/ui/detail/DetailSection.tsx";
import {EvaluationSchemeFormValues} from "../../schemas/EvaluationSchemeSchema.ts";
import {ORDINANCE} from "./evaluationSchemeConstants.ts";

export const SchemeValidationPanel = ({savedValidated}: { savedValidated: boolean }) => {
    const {register} = useFormContext<EvaluationSchemeFormValues>();
    return (
        <DetailSection title="Validación"
                       description={`Estos valores son un punto de partida y deben coincidir con la normativa vigente (${ORDINANCE}).`}
                       actions={<Badge tone={savedValidated ? "success" : "warning"} dot>{savedValidated ? "Validado" : "Sin validar"}</Badge>}>
            <label className="flex items-start gap-2 text-sm" style={{color: "var(--text-primary)"}}>
                <input type="checkbox" className="mt-1 h-4 w-4" {...register("validated")}/>
                <span>
                    Confirmo que estos valores fueron revisados con la {ORDINANCE}.
                    <span className="block text-xs" style={{color: "var(--text-tertiary)"}}>
                        Al guardar con la casilla marcada, el esquema deja de mostrarse como sin validar.
                    </span>
                </span>
            </label>
        </DetailSection>
    );
};
