import {useMemo, useState} from "react";
import {useForm} from "react-hook-form";
import {yupResolver} from "@hookform/resolvers/yup";
import {toast} from "react-toastify";

import {FundamentalCompetency, SpecificCompetency} from "../../../domain/model/academic/Curriculum.ts";
import {CurriculumService} from "../../../services/academic/CurriculumService.ts";
import {competencySchema, CompetencyFormValues, MAX_COMPETENCY_DESCRIPTION} from "../../../schemas/CompetencySchema.ts";
import {apiErrorMessage, apiFieldErrors} from "../../../utils/apiError.ts";
import {ConfigField, ErrorNotice} from "../../academic/ConfigField.tsx";

const service = CurriculumService.instance;
const num = {setValueAs: (value: unknown) => value === "" || value == null ? null : Number(value)};

type Props = {
    subjectId: number;
    gradeLevelId: number;
    /** CE a editar; sin ella se crea una nueva. */
    initial?: SpecificCompetency | null;
    /** Las demás CE de la materia y grado, para validar el código y proponer el siguiente orden. */
    siblings: SpecificCompetency[];
    fundamentalCompetencies: FundamentalCompetency[];
    /** Texto de ayuda del grupo de peso según el esquema del nivel. */
    groupHint?: string;
    onSaved: () => void;
    onCancel: () => void;
};

export const CompetencyForm = ({subjectId, gradeLevelId, initial, siblings, fundamentalCompetencies, groupHint, onSaved, onCancel}: Props) => {
    const [formError, setFormError] = useState<string | null>(null);
    const usedCodes = useMemo(
        () => new Set(siblings.filter((item) => item.id !== initial?.id).map((item) => item.code.toLowerCase())),
        [siblings, initial?.id],
    );
    const schema = useMemo(() => competencySchema(usedCodes), [usedCodes]);
    const {register, handleSubmit, setError, watch, formState: {errors, isSubmitting}} = useForm<CompetencyFormValues>({
        resolver: yupResolver(schema),
        defaultValues: {
            code: initial?.code ?? "",
            description: initial?.description ?? "",
            fundamentalCompetencyId: initial?.fundamentalCompetency?.id ?? null,
            position: initial?.position ?? null,
            weightGroup: initial?.weightGroup ?? null,
            active: initial?.active ?? true,
        },
    });
    const descriptionLength = watch("description")?.length ?? 0;

    const submit = handleSubmit(async (values) => {
        setFormError(null);
        try {
            if (initial) {
                await service.updateCompetency(initial.id, {
                    fundamentalCompetencyId: values.fundamentalCompetencyId,
                    code: values.code,
                    description: values.description,
                    position: values.position ?? initial.position ?? 1,
                    weightGroup: values.weightGroup ?? initial.weightGroup ?? 1,
                    active: values.active,
                });
                toast.success("Competencia actualizada.");
            } else {
                await service.createCompetency({
                    subjectId, gradeLevelId,
                    fundamentalCompetencyId: values.fundamentalCompetencyId,
                    code: values.code,
                    description: values.description,
                    position: values.position,
                    weightGroup: values.weightGroup,
                });
                toast.success("Competencia creada.");
            }
            onSaved();
        } catch (error) {
            const fields = apiFieldErrors(error);
            const known = (["code", "description", "position", "weightGroup"] as const).filter((name) => fields[name]);
            known.forEach((name) => setError(name, {message: fields[name]}));
            const status = (error as { status?: number })?.status;
            if (status === 409 && !known.length) setError("code", {message: apiErrorMessage(error, "Ya existe una competencia con ese código.")});
            else if (!known.length) setFormError(apiErrorMessage(error, "No se pudo guardar la competencia."));
        }
    });

    return (
        <form onSubmit={(event) => void submit(event)} noValidate className="space-y-4">
            {formError && <ErrorNotice>{formError}</ErrorNotice>}
            <fieldset disabled={isSubmitting} className="space-y-4 border-0 p-0">
                <ConfigField label="Código" required error={errors.code?.message} hint="Letras, números, punto, guion y guion bajo (hasta 20).">
                    <input className="input input-sm w-full" autoComplete="off" maxLength={20} {...register("code")}/>
                </ConfigField>
                <ConfigField label="Descripción" required error={errors.description?.message}
                             hint={`${descriptionLength}/${MAX_COMPETENCY_DESCRIPTION}`}>
                    <textarea className="textarea w-full" rows={4} {...register("description")}/>
                </ConfigField>
                <ConfigField label="Competencia fundamental" error={errors.fundamentalCompetencyId?.message}>
                    <select className="select select-sm w-full" {...register("fundamentalCompetencyId", num)}>
                        <option value="">Sin competencia fundamental</option>
                        {fundamentalCompetencies.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                    </select>
                </ConfigField>
                <div className="grid grid-cols-2 gap-4">
                    <ConfigField label="Orden" error={errors.position?.message} hint={initial ? undefined : "Vacío: al final."}>
                        <input type="number" inputMode="numeric" min={1} max={99} className="input input-sm w-full" {...register("position", num)}/>
                    </ConfigField>
                    <ConfigField label="Grupo de peso" error={errors.weightGroup?.message} hint={groupHint ?? (initial ? undefined : "Vacío: grupo 1.")}>
                        <input type="number" inputMode="numeric" min={1} max={9} className="input input-sm w-full" {...register("weightGroup", num)}/>
                    </ConfigField>
                </div>
                {initial && (
                    <label className="flex items-center gap-2 text-sm text-fg">
                        <input type="checkbox" {...register("active")}/>
                        Activa (las inactivas no salen en la planilla de notas)
                    </label>
                )}
            </fieldset>
            <div className="flex justify-end gap-2 pt-2">
                <button type="button" className="btn btn-sm" onClick={onCancel} disabled={isSubmitting}>Cancelar</button>
                <button type="submit" className="btn btn-sm btn-primary" disabled={isSubmitting}>
                    {isSubmitting ? "Guardando..." : initial ? "Guardar cambios" : "Crear competencia"}
                </button>
            </div>
        </form>
    );
};
