import {useEffect, useState} from "react";
import {Controller, useForm} from "react-hook-form";
import {yupResolver} from "@hookform/resolvers/yup";
import {useMutation, useQuery, useQueryClient} from "@tanstack/react-query";
import {toast} from "react-toastify";

import {CenterModal} from "../../components/shared/CenterModal.tsx";
import {CourseSearchSelect} from "../../components/io/input/business/CourseSearchSelect.tsx";
import {DatePicker} from "../../components/io/DatePicker.tsx";
import {Course} from "../../domain/model/course/Course.ts";
import {EnrollmentStatus} from "../../domain/student/Enrollment.ts";
import {Pagination} from "../../domain/filters/Page.ts";
import {EnrollmentService} from "../../services/student/enrollment/EnrollmentService.ts";
import {AbsenceExcuseService} from "../../services/attendance/AttendanceService.ts";
import {PublicFileService} from "../../services/public/PublicFileService.ts";
import {queryKeys} from "../../app/query/queryKeys.ts";
import {AbsenceExcuseFormValues, AbsenceExcuseSchema} from "../../schemas/AbsenceExcuseSchema.ts";
import {excuseFailure, ExcuseField} from "./excuseErrors.ts";

const enrollmentService = EnrollmentService.instance;
const excuseService = AbsenceExcuseService.instance;
const fileService = PublicFileService.instance;

const EMPTY: Partial<AbsenceExcuseFormValues> = {startDate: "", endDate: "", reason: "", support: null};

const FieldError = ({id, message}: { id: string; message?: string }) =>
    message ? <p id={id} role="alert" className="mt-1 text-xs" style={{color: "var(--danger)"}}><i className="fa fa-warning me-1"/>{message}</p> : null;

const Label = ({htmlFor, children, required}: { htmlFor?: string; children: string; required?: boolean }) => (
    <label htmlFor={htmlFor} className="mb-1 block text-xs font-semibold" style={{color: "var(--text-secondary)"}}>
        {children}{required && <span aria-hidden="true"> *</span>}
    </label>
);

/** Registro de una excusa: curso, estudiante, rango de fechas, motivo y soporte opcional (imagen subida a /files/upload). */
export const ExcuseFormModal = ({open, onClose}: { open: boolean; onClose: () => void }) => {
    const queryClient = useQueryClient();
    const [course, setCourse] = useState<Course | null>(null);
    const [formError, setFormError] = useState<string | null>(null);
    const {control, register, handleSubmit, reset, setValue, setError, clearErrors, watch, formState: {errors}} =
        useForm<AbsenceExcuseFormValues>({resolver: yupResolver(AbsenceExcuseSchema), defaultValues: EMPTY});

    useEffect(() => {
        if (!open) return;
        reset(EMPTY);
        setCourse(null);
        setFormError(null);
    }, [open, reset]);

    const startDate = watch("startDate");
    const support = watch("support");

    const enrollmentsQuery = useQuery({
        queryKey: [...queryKeys.enrollments.all, "excuse-students", course?.id],
        queryFn: ({signal}) => enrollmentService.withSignal(signal).byCourse(course!.id, "", Pagination.of(0, 200)),
        enabled: open && Boolean(course),
        meta: {errorMessage: "No se pudieron cargar los estudiantes del curso."},
    });
    const students = (enrollmentsQuery.data?.content ?? []).filter((item) => item.status !== EnrollmentStatus.WITHDRAWN);

    const save = useMutation({
        mutationFn: async (values: AbsenceExcuseFormValues) => {
            const supportUrl = values.support ? await fileService.upload(values.support) : undefined;
            return excuseService.register({
                studentId: values.studentId, courseId: values.courseId, startDate: values.startDate,
                endDate: values.endDate, reason: values.reason.trim(), supportUrl,
            });
        },
        onSuccess: () => {
            toast.success("Excusa registrada.");
            void queryClient.invalidateQueries({queryKey: queryKeys.excuses.all});
            void queryClient.invalidateQueries({queryKey: queryKeys.attendance.all});
            void queryClient.invalidateQueries({queryKey: queryKeys.alerts.all});
            onClose();
        },
        onError: (error) => {
            const failure = excuseFailure(error, "No se pudo registrar la excusa.");
            Object.entries(failure.fields).forEach(([field, message]) => setError(field as ExcuseField, {type: "server", message}));
            setFormError(failure.message);
        },
    });

    const submit = handleSubmit((values) => {
        setFormError(null);
        save.mutate(values);
    });

    return (
        <CenterModal title="Nueva excusa" isOpen={open} onClose={() => !save.isPending && onClose()} className="max-w-xl"
                     description="Las ausencias y tardanzas del rango con una excusa aprobada no cuentan en la asistencia.">
            <form onSubmit={submit} noValidate className="space-y-4">
                {formError && (
                    <div role="alert" className="rounded-xl px-3 py-2 text-sm" style={{background: "var(--danger-soft)", color: "var(--danger)"}}>
                        <i className="fa fa-triangle-exclamation me-2"/>{formError}
                    </div>
                )}

                <div>
                    <Label required>Curso</Label>
                    <CourseSearchSelect value={course} hasError={Boolean(errors.courseId)} onChange={(next) => {
                        setCourse(next);
                        setValue("courseId", next?.id as number, {shouldValidate: Boolean(errors.courseId)});
                        setValue("studentId", undefined as unknown as number);
                    }}/>
                    <FieldError id="excuse-course-error" message={errors.courseId?.message}/>
                </div>

                <div>
                    <Label htmlFor="excuse-student" required>Estudiante</Label>
                    <select className="select" id="excuse-student" disabled={!course || enrollmentsQuery.isLoading}
                                 aria-invalid={Boolean(errors.studentId)} aria-describedby={errors.studentId ? "excuse-student-error" : undefined}
                                 {...register("studentId", {setValueAs: (value) => value === "" ? undefined : Number(value),
                                     onChange: () => clearErrors("studentId")})}>
                        <option value="">{!course ? "Elige primero el curso" : enrollmentsQuery.isLoading ? "Cargando..." : students.length ? "Elige el estudiante" : "El curso no tiene estudiantes"}</option>
                        {students.map((item) => (
                            <option key={item.student.id} value={item.student.id}>{`${item.student.lastname}, ${item.student.firstname}`}</option>
                        ))}
                    </select>
                    <FieldError id="excuse-student-error" message={errors.studentId?.message}/>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                        <Controller name="startDate" control={control} render={({field}) => (
                            <DatePicker label="Desde *" value={field.value ?? ""} placeholder="Fecha inicial"
                                        onChange={(value) => {field.onChange(value); clearErrors(["startDate", "endDate"]);}}/>
                        )}/>
                        <FieldError id="excuse-start-error" message={errors.startDate?.message}/>
                    </div>
                    <div>
                        <Controller name="endDate" control={control} render={({field}) => (
                            <DatePicker label="Hasta *" value={field.value ?? ""} min={startDate || undefined} placeholder="Fecha final"
                                        onChange={(value) => {field.onChange(value); clearErrors("endDate");}}/>
                        )}/>
                        <FieldError id="excuse-end-error" message={errors.endDate?.message}/>
                    </div>
                </div>

                <div>
                    <Label htmlFor="excuse-reason" required>Motivo</Label>
                    <textarea id="excuse-reason" rows={3} maxLength={500} className="input h-auto min-h-[5rem] w-full resize-none py-3"
                              placeholder="Por qué faltó el estudiante" aria-invalid={Boolean(errors.reason)}
                              aria-describedby={errors.reason ? "excuse-reason-error" : undefined}
                              {...register("reason")}/>
                    <FieldError id="excuse-reason-error" message={errors.reason?.message}/>
                </div>

                <div>
                    <Label htmlFor="excuse-support">Soporte (opcional)</Label>
                    <input id="excuse-support" type="file" accept="image/*" className="input w-full text-sm"
                           aria-invalid={Boolean(errors.support)}
                           onChange={(event) => {
                               setValue("support", event.target.files?.[0] ?? null, {shouldValidate: true});
                           }}/>
                    <p className="mt-1 text-xs" style={{color: "var(--text-tertiary)"}}>
                        {support ? support.name : "Certificado o nota escaneada, en imagen (máximo 10 MB)."}
                    </p>
                    <FieldError id="excuse-support-error" message={errors.support?.message}/>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                    <button type="button" className="btn" disabled={save.isPending} onClick={onClose}>Cancelar</button>
                    <button type="submit" className="btn btn-primary" disabled={save.isPending}>
                        {save.isPending ? <><i className="fa fa-spinner fa-spin"/>Guardando...</> : "Registrar excusa"}
                    </button>
                </div>
            </form>
        </CenterModal>
    );
};
