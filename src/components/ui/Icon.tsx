import {cn} from "../../lib/cn.ts";

/** Nombre de clase Font Awesome (por ejemplo "fa-plus"). Se sustituirá por un mapa de Lucide en la fase 3. */
export type IconName = string;

type IconProps = {
    name: IconName;
    className?: string;
    /** Si es el único contenido de un control, exponer una etiqueta; si no, el icono se oculta a lectores. */
    label?: string;
};

export const Icon = ({name, className, label}: IconProps) => (
    <i
        className={cn("fa", name, className)}
        {...(label ? {role: "img", "aria-label": label} : {"aria-hidden": true})}
    />
);
