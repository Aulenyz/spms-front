import {useState} from "react";
import {cn} from "../../lib/cn.ts";

type SchoolLogoProps = {src?: string | null; name?: string | null; className?: string; alt?: string};

/** Logo del colegio en un cuadrado redondeado; sin imagen, o si no carga, un ícono de edificio. */
export const SchoolLogo = ({src, name, className, alt}: SchoolLogoProps) => {
    const [failed, setFailed] = useState<string | null>(null);
    const shape = cn("flex shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-line bg-surface", className);
    if (src && failed !== src) {
        return <span className={shape}><img src={src} alt={alt ?? (name ? `Logo de ${name}` : "")} className="h-full w-full object-cover" onError={() => setFailed(src)}/></span>;
    }
    return <span className={cn(shape, "text-fg-muted")} aria-hidden="true"><i className="fa fa-school text-xl"/></span>;
};
