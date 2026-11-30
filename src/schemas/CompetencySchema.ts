import {boolean, InferType, number, object, string} from "yup";

export const MAX_COMPETENCY_CODE = 20;
export const MAX_COMPETENCY_DESCRIPTION = 500;
export const MAX_COMPETENCY_GROUP = 9;

const optionalWhole = (max: number, message: string) => number().nullable().defined()
    .transform((value, original) => original === "" || original == null || Number.isNaN(value) ? null : value)
    .typeError(message)
    .test("whole", message, (value) => value == null || (Number.isInteger(value) && value >= 1 && value <= max));

/**
 * @param usedCodes códigos ya usados por las demás CE de la materia y grado (en minúsculas); el código es
 * único sin distinguir mayúsculas.
 */
export const competencySchema = (usedCodes: ReadonlySet<string>) => object({
    code: string().trim()
        .required("El código es obligatorio.")
        .max(MAX_COMPETENCY_CODE, `Máximo ${MAX_COMPETENCY_CODE} caracteres.`)
        .matches(/^[A-Za-z0-9._-]*$/, "Solo letras, números, punto, guion y guion bajo.")
        .test("unique", "Ya existe una competencia con ese código.", (value) => !value || !usedCodes.has(value.toLowerCase())),
    description: string().trim()
        .required("La descripción es obligatoria.")
        .max(MAX_COMPETENCY_DESCRIPTION, `Máximo ${MAX_COMPETENCY_DESCRIPTION} caracteres.`),
    fundamentalCompetencyId: number().nullable().defined()
        .transform((value, original) => original === "" || original == null || Number.isNaN(value) ? null : value),
    position: optionalWhole(99, "Debe ser un entero entre 1 y 99."),
    weightGroup: optionalWhole(MAX_COMPETENCY_GROUP, `Debe ser un entero entre 1 y ${MAX_COMPETENCY_GROUP}.`),
    active: boolean().required(),
});

export type CompetencyFormValues = InferType<ReturnType<typeof competencySchema>>;
