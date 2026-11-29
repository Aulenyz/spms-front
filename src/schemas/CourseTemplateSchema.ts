import {InferType, mixed, number, object, string} from "yup";
import {GradeType, Specialization} from "../domain/model/course/Course.ts";
import {Messages} from "../domain/types/Messages.ts";

export const MAX_TEMPLATE_SECTIONS = 20;

/** Qué catálogos obligan a elegir: solo si hay datos que elegir (y grado/jornada solo al crear). */
export type CourseTemplateContext = {
    editing: boolean;
    hasGrades: boolean;
    hasShifts: boolean;
};

const optionalId = number().nullable().transform((value, original) =>
    original === "" || original === null || Number.isNaN(value) ? null : value);

export const courseTemplateSchema = object({
    name: string().trim().required("El nombre es obligatorio.").max(40, Messages.LengthOfN(40)),
    count: number()
        .typeError("Indica la cantidad de secciones.")
        .required("Indica la cantidad de secciones.")
        .integer("Debe ser un número entero.")
        .min(1, "Debe haber al menos 1 sección.")
        .max(MAX_TEMPLATE_SECTIONS, `No puede haber más de ${MAX_TEMPLATE_SECTIONS} secciones.`),
    type: mixed<GradeType>().oneOf(Object.values(GradeType), "Selecciona un tipo.").required("Selecciona un tipo."),
    educationLevelId: optionalId.defined(),
    gradeLevelId: optionalId.defined()
        .test("grade-required", "Selecciona el grado.", (value, ctx) => {
            const context = ctx.options.context as CourseTemplateContext | undefined;
            const required = Boolean(context?.hasGrades && !context.editing) || ctx.parent.educationLevelId != null;
            return !required || value != null;
        }),
    shiftId: optionalId.defined().test("shift-required", "Selecciona la jornada.", (value, ctx) => {
        const context = ctx.options.context as CourseTemplateContext | undefined;
        return !(context?.hasShifts && !context.editing) || value != null;
    }),
    specialization: mixed<Specialization>().nullable().defined(),
});

export type CourseTemplateFormValues = InferType<typeof courseTemplateSchema>;
