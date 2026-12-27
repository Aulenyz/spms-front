export const MIN_AGE_YEARS = 1;
/** Letras (con acentos), espacios, apóstrofo, punto y guion. */
export const NAME_PATTERN = /^\p{L}[\p{L}\p{M} .'’-]*$/u;
export const NAME_MESSAGE = "Usa solo letras, espacios, guiones o apóstrofos.";

/** Hoy a las 00:00 de la hora local. */
export const today = () => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
};

/** Fecha más reciente permitida para nacer: hoy menos la edad mínima. */
export const latestBirthDate = () => {
    const limit = today();
    limit.setFullYear(limit.getFullYear() - MIN_AGE_YEARS);
    return limit;
};
