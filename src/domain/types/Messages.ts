export class Messages {
    static RequiredField: string = 'Este campo es requerido.';
    static PasswordNotMatches: string = 'Las contraseñas deben coincidir.';
    static MinLengthOf8: string = 'Usa 8 caracteres o más.';
    static MinLengthOf20: string = 'Usa 20 caracteres o más.';
    static matchesPassword: string = 'La nueva contraseña no puede ser igual a la actual.';
    static oneMayus: string = 'Incluye al menos una mayúscula.';
    static oneMin: string = 'Incluye al menos una minúscula.';
    static Unavailable: string = 'No disponible';
    static LengthOfN = (length: number) => `Este campo debe tener ${length} caracteres o menos.`;
    static InvalidGradeType: string = 'Elige un tipo de grado.';
    static InvalidEmail: string = 'Escribe un correo válido.';
    static InvalidKey: string = 'Debe contener solo letras mayúsculas y guion bajo (_)';
}