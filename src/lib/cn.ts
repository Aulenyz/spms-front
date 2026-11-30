import clsx, {ClassValue} from "clsx";

/** Une clases condicionales (envoltorio de clsx; sin tailwind-merge por decisión del sistema de diseño). */
export const cn = (...inputs: ClassValue[]): string => clsx(inputs);
