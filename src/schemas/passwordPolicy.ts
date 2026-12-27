/** Regla de contraseñas de la API para el registro y la recuperación. */
export const PASSWORD_RULE = "De 8 a 64 caracteres, con al menos una mayúscula y una minúscula.";

export const meetsPasswordRule = (value: string) =>
    value.length >= 8 && value.length <= 64 && /[A-Z]/.test(value) && /[a-z]/.test(value)
    // La API no admite más de 72 bytes (las tildes y la ñ ocupan dos)
    && new TextEncoder().encode(value).length <= 72;
