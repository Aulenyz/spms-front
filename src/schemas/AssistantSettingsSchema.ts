import {boolean, InferType, number, object} from "yup";

export type AssistantSettingsContext = { maxDailyLimit: number };

const limit = (label: string) => number()
    .transform((value, original) => original === "" || original == null ? NaN : value)
    .typeError(`${label}: indica un número.`)
    .required(`${label}: indica un número.`)
    .integer("Debe ser un número entero.")
    .min(1, "El límite debe ser al menos 1.")
    .test("max", "", (value, ctx) => {
        const max = (ctx.options.context as AssistantSettingsContext | undefined)?.maxDailyLimit;
        return max == null || value == null || value <= max
            ? true
            : ctx.createError({message: `El límite no puede pasar de ${max.toLocaleString("es-DO")}.`});
    });

export const assistantSettingsSchema = object({
    enabled: boolean().required(),
    organizationDailyLimit: limit("Límite de la organización"),
    userDailyLimit: limit("Límite por usuario"),
});

export type AssistantSettingsFormValues = InferType<typeof assistantSettingsSchema>;
