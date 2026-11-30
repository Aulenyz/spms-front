import {mixed, number, object, ObjectSchema, string} from "yup";
import {Messages} from "../domain/types/Messages.ts";

export type AbsenceExcuseFormValues = {
    courseId: number;
    studentId: number;
    startDate: string;
    endDate: string;
    reason: string;
    support?: File | null;
};

export const SUPPORT_MAX_BYTES = 10 * 1024 * 1024;

export const AbsenceExcuseSchema: ObjectSchema<AbsenceExcuseFormValues> = object({
    courseId: number().typeError("Elige el curso.").required("Elige el curso.").positive("Elige el curso."),
    studentId: number().typeError("Elige el estudiante.").required("Elige el estudiante.").positive("Elige el estudiante."),
    startDate: string().required("Indica la fecha inicial."),
    endDate: string().required("Indica la fecha final.")
        .test("not-before-start", "La fecha final no puede ser anterior a la inicial.",
            (value, context) => !value || !context.parent.startDate || value >= context.parent.startDate),
    reason: string().trim().required(Messages.RequiredField).max(500, Messages.LengthOfN(500)),
    support: mixed<File>().nullable().optional()
        .test("image", "El soporte debe ser una imagen (JPG, PNG o similar).", (file) => !file || file.type.startsWith("image/"))
        .test("size", "El soporte no puede pesar más de 10 MB.", (file) => !file || file.size <= SUPPORT_MAX_BYTES),
});
