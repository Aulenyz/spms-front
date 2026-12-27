export type HelpType =
    | "Acceso"
    | "Académico"
    | "Pagos"
    | "Usuarios"
    | "Configuración"
    | "Errores";

export type HelpArea =
    | "General"
    | "Estudiantes"
    | "Cursos"
    | "Representantes"
    | "Pagos"
    | "Usuarios y roles"
    | "Cursos base"
    | "Sistema";

export type HelpArticle = {
    id: string;
    type: HelpType;
    area: HelpArea;
    title: string;
    question: string;
    answer: string;
    solution: string[];
    tags: string[];
};

export const helpTypeOptions: Array<{value: "" | HelpType; description: string}> = [
    {value: "", description: "Todos los tipos"},
    {value: "Acceso", description: "Acceso"},
    {value: "Académico", description: "Académico"},
    {value: "Pagos", description: "Pagos"},
    {value: "Usuarios", description: "Usuarios"},
    {value: "Configuración", description: "Configuración"},
    {value: "Errores", description: "Errores"},
];

export const helpAreaOptions: Array<{value: "" | HelpArea; description: string}> = [
    {value: "", description: "Todas las áreas"},
    {value: "General", description: "General"},
    {value: "Estudiantes", description: "Estudiantes"},
    {value: "Cursos", description: "Cursos"},
    {value: "Representantes", description: "Representantes"},
    {value: "Pagos", description: "Pagos"},
    {value: "Usuarios y roles", description: "Usuarios y roles"},
    {value: "Cursos base", description: "Cursos base"},
    {value: "Sistema", description: "Sistema"},
];

export const helpArticles: HelpArticle[] = [
    {
        id: "change-workspace",
        type: "Acceso",
        area: "General",
        title: "Cambiar de colegio",
        question: "¿Cómo cambio de colegio dentro del sistema?",
        answer: "Desde la parte superior puedes abrir el selector con el logo del colegio y cambiar a otro de los que tengas asignados.",
        solution: [
            "Pulsa el logo del colegio actual en la parte superior.",
            "Selecciona el nuevo colegio del listado.",
            "Espera unos segundos mientras el sistema actualiza la sesión.",
            "Si en el nuevo colegio tienes permisos distintos, el menú se ajusta automáticamente.",
        ],
        tags: ["colegio", "organización", "cambio", "permisos"],
    },
    {
        id: "no-dashboard-access",
        type: "Acceso",
        area: "Sistema",
        title: "No tengo acceso al inicio",
        question: "¿Qué pasa si mi usuario ya no tiene permiso para entrar en la pantalla de inicio?",
        answer: "La aplicación intenta llevarte a la primera pantalla que sí tengas autorizada.",
        solution: [
            "Vuelve a cargar la aplicación o cambia de colegio.",
            "Si tienes permisos en otro módulo, entrarás directamente ahí.",
            "Si no tienes acceso a ninguna pantalla principal, verás una pantalla 403.",
            "Solicita a un administrador que revise los permisos de tu rol si necesitas más acceso.",
        ],
        tags: ["dashboard", "403", "permisos", "roles"],
    },
    {
        id: "student-search-create",
        type: "Académico",
        area: "Estudiantes",
        title: "Buscar o crear un estudiante",
        question: "¿Cómo registro una inscripción si primero necesito elegir al estudiante?",
        answer: "El flujo de inscripción empieza buscando al estudiante por matrícula o nombre y, si no existe, permite crearlo.",
        solution: [
            "En la inscripción, usa el buscador de estudiante con matrícula o nombre.",
            "Selecciona el estudiante cuando aparezca en la lista.",
            "Si no existe, abre el modal lateral para registrarlo.",
            "Después de guardarlo, vuelve al selector y elige el estudiante recién creado.",
        ],
        tags: ["estudiante", "matrícula", "inscripción", "registro"],
    },
    {
        id: "guardian-selection",
        type: "Académico",
        area: "Representantes",
        title: "Asignar representantes",
        question: "¿Cómo agrego uno o varios representantes al registrar un pago o una inscripción?",
        answer: "Después de elegir el estudiante, el sistema carga los representantes vinculados y también te permite registrar nuevos desde el mismo flujo.",
        solution: [
            "Busca y selecciona el estudiante.",
            "Revisa los representantes ya asociados y agrégalos al listado inferior.",
            "Si falta uno, usa el formulario lateral para crear un nuevo representante.",
            "Confirma que las tarjetas inferiores muestren todos los representantes requeridos antes de continuar.",
        ],
        tags: ["representantes", "padres", "tutores", "inscripción"],
    },
    {
        id: "course-selection",
        type: "Académico",
        area: "Cursos",
        title: "Elegir curso para un estudiante",
        question: "¿Cómo selecciono el curso después de elegir al estudiante?",
        answer: "Luego del estudiante se habilita el selector de curso con búsqueda.",
        solution: [
            "Primero selecciona un estudiante válido.",
            "Abre el selector de curso y escribe el nombre o división.",
            "Desplázate para cargar más resultados si el curso no aparece de inmediato.",
            "Selecciona el curso correcto antes de seguir al siguiente paso.",
        ],
        tags: ["curso", "estudiante", "selector", "scroll"],
    },
    {
        id: "collection-stepper",
        type: "Pagos",
        area: "Pagos",
        title: "Registrar un pago",
        question: "¿Qué información debo completar para registrar un pago?",
        answer: "El flujo se divide por pasos: estudiante, curso, representantes, recursos o aportes y revisión final.",
        solution: [
            "Busca y selecciona al estudiante.",
            "Elige el curso correspondiente si el flujo lo requiere.",
            "Agrega uno o varios representantes.",
            "Selecciona recursos, aportes o conceptos de pago.",
            "Revisa el resumen lateral antes de guardar.",
        ],
        tags: ["pago", "cobro", "factura", "revisión"],
    },
    {
        id: "subject-management",
        type: "Configuración",
        area: "Cursos",
        title: "Crear o editar materias",
        question: "¿Cómo se administran las materias del sistema?",
        answer: "Las materias se gestionan desde la pantalla de Materias con tarjetas, filtros y un modal lateral.",
        solution: [
            "Ve a Configuración académica > Materias.",
            "Usa el botón de Nueva materia para abrir el formulario.",
            "Completa nombre, código y descripción.",
            "Si necesitas ajustar una existente, usa Editar desde la tarjeta.",
            "Para activar o inactivar una materia, usa la rueda de opciones.",
        ],
        tags: ["materias", "subject", "configuración", "estado"],
    },
    {
        id: "course-template-next-year",
        type: "Configuración",
        area: "Cursos base",
        title: "Cursos base para el próximo año escolar",
        question: "¿Los cambios en los cursos base afectan el próximo año?",
        answer: "Sí. El formulario indica que esos cambios se reflejan en el sistema para el próximo año escolar.",
        solution: [
            "Abre Configuración académica > Cursos base.",
            "Crea o edita el curso base que necesitas.",
            "Revisa la nota visible en el formulario antes de guardar.",
            "Coordina con el administrador académico si el próximo año escolar ya fue configurado.",
        ],
        tags: ["cursos base", "curso", "próximo año", "configuración"],
    },
    {
        id: "roles-and-authorities",
        type: "Usuarios",
        area: "Usuarios y roles",
        title: "Asignar permisos a un rol",
        question: "¿Cómo se agregan o quitan permisos a un rol?",
        answer: "En los detalles del rol, la sección Permisos muestra los disponibles y los asignados, y puedes moverlos entre las dos listas.",
        solution: [
            "Entra a Gestión de usuarios > Roles.",
            "Abre Detalles del rol que deseas modificar.",
            "Ve a la sección Permisos.",
            "Usa los botones o arrastra el permiso entre Disponibles y Asignados.",
            "Espera la confirmación visual del movimiento antes de salir.",
        ],
        tags: ["roles", "permisos", "asignación", "arrastrar"],
    },
    {
        id: "invite-user-register",
        type: "Usuarios",
        area: "Usuarios y roles",
        title: "Registro por invitación",
        question: "¿Qué debe hacer un usuario invitado para registrarse?",
        answer: "El invitado entra al enlace público de registro y completa sus datos sin iniciar sesión.",
        solution: [
            "Abre el enlace recibido por invitación.",
            "Completa nombres, apellidos, usuario, contraseña, género y documento.",
            "Si el documento es cédula, usa 11 dígitos con formato válido.",
            "Sube la imagen si aplica y confirma el registro.",
        ],
        tags: ["invitación", "registro", "enlace", "usuario"],
    },
    {
        id: "403-access-denied",
        type: "Errores",
        area: "Sistema",
        title: "Pantalla 403: acceso restringido",
        question: "¿Qué significa ver un error 403 dentro del sistema?",
        answer: "Significa que el usuario autenticado no tiene permiso para entrar en esa sección en el colegio actual.",
        solution: [
            "Verifica si estás en el colegio correcto.",
            "Si tienes varios colegios, cambia desde la parte superior.",
            "Si el problema sigue, solicita a un administrador que revise el rol y los permisos asignados.",
            "Si no necesitas esa sección, usa otra pestaña permitida del menú.",
        ],
        tags: ["403", "permisos", "acceso", "colegio"],
    },
    {
        id: "server-unavailable",
        type: "Errores",
        area: "Sistema",
        title: "La aplicación no carga información",
        question: "¿Qué hago si la aplicación no carga o aparece un problema de conexión?",
        answer: "Cuando la aplicación no puede comunicarse correctamente con el sistema, se muestra una pantalla de servicio no disponible.",
        solution: [
            "Confirma si tienes conexión a internet o red interna.",
            "Recarga la página con el botón Reintentar.",
            "Si continúa fallando, valida con el equipo técnico si el sistema está en mantenimiento o si el navegador tiene alguna restricción de acceso.",
            "Escala el caso a un administrador si afecta a todo el colegio.",
        ],
        tags: ["503", "servidor", "sin conexión", "acceso"],
    },
];
