import {useEffect, useMemo, useState} from "react";
import {Controller, useForm, useWatch} from "react-hook-form";
import {yupResolver} from "@hookform/resolvers/yup";
import {toast} from "react-toastify";

import {CourseTemplate, GradeType, GradeTypeLabel} from "../../../domain/model/course/Course.ts";
import {EducationLevelCode} from "../../../domain/model/academic/Academic.ts";
import {CourseTemplateService} from "../../../services/course/CourseTemplateService.ts";
import {
    CourseTemplateContext,
    courseTemplateSchema,
    CourseTemplateFormValues,
    MAX_TEMPLATE_SECTIONS,
} from "../../../schemas/CourseTemplateSchema.ts";
import {apiErrorMessage, apiFieldErrors} from "../../../utils/apiError.ts";
import {useEducationLevels, useGradeLevels, useShifts} from "../../academic/useAcademicCatalog.ts";
import {SpecializationSelect} from "./SpecializationSelect.tsx";

const courseTemplateService = CourseTemplateService.instance;

/** Tipos de curso que admite cada nivel. */
const TYPES_BY_LEVEL: Record<EducationLevelCode, GradeType[]> = {
    INITIAL: [GradeType.INITIAL],
    PRIMARY: [GradeType.PRIMARY],
    SECONDARY: [GradeType.SECONDARY],
    TECHNICAL: [GradeType.TECHNICAL],
};

const labelStyle = {color: "var(--text-secondary)"};

const FieldError = ({id, message}: { id: string; message?: string }) => message
    ? <p id={id} role="alert" className="mt-1 text-xs text-red-600"><i className="fa fa-warning mr-1" aria-hidden="true"/>{message}</p>
    : null;

export const CourseTemplateForm = ({
    initial,
    onDone,
    onSaved,
}: {
    initial?: CourseTemplate | null;
    onDone: () => void;
    onSaved?: () => void;
}) => {
    const [formError, setFormError] = useState<string | null>(null);
    const isEdit = Boolean(initial?.id);

    const levels = useEducationLevels();
    const grades = useGradeLevels();
    const shifts = useShifts();
    const catalogsLoading = levels.isPending || grades.isPending || shifts.isPending;
    const catalogsFailed = levels.isError || grades.isError || shifts.isError;

    const context: CourseTemplateContext = {
        editing: isEdit,
        hasGrades: (grades.data?.length ?? 0) > 0,
        hasShifts: (shifts.data?.length ?? 0) > 0,
    };

    const {
        register, handleSubmit, control, setValue, getValues, reset, setError,
        formState: {errors, isSubmitting},
    } = useForm<CourseTemplateFormValues>({
        resolver: yupResolver(courseTemplateSchema),
        context,
        defaultValues: {
            name: "", count: 1, type: undefined, educationLevelId: null, gradeLevelId: null, shiftId: null, specialization: null,
        },
    });

    useEffect(() => {
        if (!initial) return;
        reset({
            name: (initial.name ?? "").toString(),
            count: Number.isFinite(initial.count) ? initial.count : 1,
            type: initial.type,
            educationLevelId: initial.gradeLevel?.educationLevelId ?? null,
            gradeLevelId: initial.gradeLevel?.id ?? null,
            shiftId: initial.shift?.id ?? null,
            specialization: initial.specialization ?? null,
        });
    }, [initial, reset]);

    const [educationLevelId, type] = useWatch({control, name: ["educationLevelId", "type"]});
    const selectedLevel = levels.data?.find((level) => level.id === educationLevelId);
    const gradeOptions = useMemo(
        () => (grades.data ?? []).filter((grade) => grade.educationLevelId === educationLevelId),
        [grades.data, educationLevelId]);

    // Los selects nativos pierden el valor si sus opciones llegan después de asignarlo; se reasigna al llegar.
    useEffect(() => {
        setValue("gradeLevelId", getValues("gradeLevelId"));
        setValue("shiftId", getValues("shiftId"));
    }, [gradeOptions, shifts.data, getValues, setValue]);
    // En Inicial el tipo es siempre el mismo, así que no se pregunta: se asigna al elegir el nivel.
    const typeImplied = selectedLevel?.code === "INITIAL";
    const typeOptions = selectedLevel ? TYPES_BY_LEVEL[selectedLevel.code] : Object.values(GradeType);

    const onLevelChange = (value: string) => {
        const id = value === "" ? null : Number(value);
        setValue("educationLevelId", id, {shouldValidate: Boolean(errors.educationLevelId)});
        setValue("gradeLevelId", null);
        const level = levels.data?.find((item) => item.id === id);
        if (!level) return;
        const allowed = TYPES_BY_LEVEL[level.code];
        if (!type || !allowed.includes(type)) setValue("type", allowed.length === 1 ? allowed[0] : undefined as unknown as GradeType);
    };

    const submit = handleSubmit(async (values) => {
        setFormError(null);
        const payload = {
            name: values.name.trim(),
            count: values.count,
            type: values.type,
            specializationId: values.specialization?.id ?? null,
            gradeLevelId: values.gradeLevelId ?? undefined,
            shiftId: values.shiftId ?? undefined,
        };
        try {
            if (isEdit) {
                await courseTemplateService.update(initial?.id, payload);
                toast.success("Curso base actualizado.");
            } else {
                await courseTemplateService.create("", payload);
                toast.success("Curso base creado.");
            }
            onSaved?.();
            onDone();
        } catch (error) {
            // El 400 de la API puede traer errores por campo; los demás se muestran arriba del formulario.
            const fields = apiFieldErrors(error);
            const known = (["name", "count", "type", "gradeLevelId", "shiftId"] as const).filter((field) => fields[field]);
            known.forEach((field) => setError(field, {type: "server", message: fields[field]}));
            if (known.length === 0) setFormError(apiErrorMessage(error, "No se pudo guardar el curso base."));
        }
    });

    const retryCatalogs = () => {
        void levels.refetch();
        void grades.refetch();
        void shifts.refetch();
    };
    const blocked = catalogsLoading || catalogsFailed;

    return (
        <form className="flex min-h-0 flex-1 flex-col" onSubmit={(event) => void submit(event)} noValidate>
            <div className="flex-1 space-y-3 overflow-y-auto px-1 pb-4 pt-1">
                <div className="rounded-[20px] border px-4 py-3" style={{borderColor: "var(--border-soft)", background: "var(--surface-muted)"}}>
                    <div className="flex items-start gap-3">
                        <span className="inline-flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full"
                              style={{background: "var(--accent-soft)", color: "var(--accent)"}}>
                            <i className="fa fa-calendar" aria-hidden="true"/>
                        </span>
                        <div className="min-w-0">
                            <p className="text-xs font-semibold uppercase tracking-[0.16em]" style={{color: "var(--text-tertiary)"}}>Nota</p>
                            <p className="mt-1 text-sm leading-6" style={{color: "var(--text-secondary)"}}>
                                Estos cambios se reflejarán en el sistema para el próximo año escolar.
                            </p>
                        </div>
                    </div>
                </div>

                {formError && (
                    <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                        <i className="fa fa-warning mr-2" aria-hidden="true"/>{formError}
                    </div>
                )}
                {catalogsFailed && (
                    <div role="alert" className="flex items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                        <span>No se pudieron cargar los niveles, grados y jornadas.</span>
                        <button type="button" className="btn btn-xs" onClick={retryCatalogs}>Reintentar</button>
                    </div>
                )}

                <div>
                    <label htmlFor="template-name" className="mb-1 block text-xs font-semibold" style={labelStyle}>Nombre*</label>
                    <input id="template-name" className="input input-sm w-full" placeholder="Nombre del curso" maxLength={40}
                           aria-invalid={Boolean(errors.name)} aria-describedby="template-name-error" {...register("name")}/>
                    <FieldError id="template-name-error" message={errors.name?.message}/>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                        <label htmlFor="template-level" className="mb-1 block text-xs font-semibold" style={labelStyle}>
                            Nivel{isEdit ? "" : "*"}
                        </label>
                        <select id="template-level" className="select select-sm w-full" disabled={catalogsLoading}
                                value={educationLevelId ?? ""} onChange={(event) => onLevelChange(event.target.value)}>
                            <option value="">{catalogsLoading ? "Cargando..." : "Seleccionar nivel"}</option>
                            {(levels.data ?? []).map((level) => (
                                <option key={level.id} value={level.id} disabled={TYPES_BY_LEVEL[level.code].length === 0}>
                                    {level.name}{TYPES_BY_LEVEL[level.code].length === 0 ? " (aún no disponible)" : ""}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label htmlFor="template-grade" className="mb-1 block text-xs font-semibold" style={labelStyle}>
                            Grado{isEdit ? "" : "*"}
                        </label>
                        <select id="template-grade" className="select select-sm w-full" disabled={!educationLevelId}
                                aria-invalid={Boolean(errors.gradeLevelId)} aria-describedby="template-grade-error"
                                {...register("gradeLevelId", {setValueAs: (value) => value === "" || value == null ? null : Number(value)})}>
                            <option value="">{educationLevelId ? "Seleccionar grado" : "Elige primero el nivel"}</option>
                            {gradeOptions.map((grade) => <option key={grade.id} value={grade.id}>{grade.name}</option>)}
                        </select>
                        <FieldError id="template-grade-error" message={errors.gradeLevelId?.message}/>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className={typeImplied ? "sm:col-span-2" : undefined}>
                        <label htmlFor="template-shift" className="mb-1 block text-xs font-semibold" style={labelStyle}>
                            Jornada{isEdit ? "" : "*"}
                        </label>
                        <select id="template-shift" className="select select-sm w-full" disabled={catalogsLoading}
                                aria-invalid={Boolean(errors.shiftId)} aria-describedby="template-shift-error"
                                {...register("shiftId", {setValueAs: (value) => value === "" || value == null ? null : Number(value)})}>
                            <option value="">{catalogsLoading ? "Cargando..." : "Seleccionar jornada"}</option>
                            {(shifts.data ?? []).map((shift) => <option key={shift.id} value={shift.id}>{shift.name}</option>)}
                        </select>
                        <FieldError id="template-shift-error" message={errors.shiftId?.message}/>
                    </div>
                    {!typeImplied && (
                        <div>
                            <label htmlFor="template-type" className="mb-1 block text-xs font-semibold" style={labelStyle}>Tipo*</label>
                            <select id="template-type" className="select select-sm w-full"
                                    aria-invalid={Boolean(errors.type)} aria-describedby="template-type-error" {...register("type")}>
                                <option value="">Seleccionar tipo</option>
                                {typeOptions.map((option) => <option key={option} value={option}>{GradeTypeLabel[option]}</option>)}
                            </select>
                            <FieldError id="template-type-error" message={errors.type?.message}/>
                        </div>
                    )}
                </div>

                <div>
                    <label htmlFor="template-count" className="mb-1 block text-xs font-semibold" style={labelStyle}>Cantidad de secciones*</label>
                    <input id="template-count" type="number" inputMode="numeric" min={1} max={MAX_TEMPLATE_SECTIONS}
                           className="input input-sm w-full" placeholder="Ej: 3"
                           aria-invalid={Boolean(errors.count)} aria-describedby="template-count-error"
                           {...register("count", {setValueAs: (value) => value === "" || value == null ? NaN : Number(value)})}/>
                    <FieldError id="template-count-error" message={errors.count?.message}/>
                </div>

                <Controller control={control} name="specialization" render={({field}) => (
                    <SpecializationSelect value={field.value ?? null} onChange={field.onChange}/>
                )}/>
            </div>

            <div className="flex items-center justify-end gap-2 border-t pt-3" style={{borderColor: "var(--border-soft)"}}>
                <button type="button" className="btn btn-sm" onClick={onDone} disabled={isSubmitting}>Cancelar</button>
                <button type="submit" className="btn btn-sm btn-primary" disabled={isSubmitting || blocked}>
                    {isSubmitting ? "Guardando..." : "Guardar"}
                    <i className="fa fa-save ms-2" aria-hidden="true"/>
                </button>
            </div>
        </form>
    );
};
