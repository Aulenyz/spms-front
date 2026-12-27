import {useId} from "react";

/**
 * Logo de Aula: hermano del logo de la app (la «A» con birrete y circuito) con una chispa de IA en lugar del birrete.
 * Se dibuja en SVG para escalar sin pérdida y heredar la paleta azul-violeta de la marca. Con `label` vacío es decorativo.
 */
export const AulaLogo = ({size = 40, label = "Aula"}: {size?: number; label?: string}) => {
    const gradient = useId();
    return (
        <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label={label || undefined} aria-hidden={label ? undefined : true}
             className="shrink-0">
            <defs>
                <linearGradient id={gradient} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#1e3a8a"/>
                    <stop offset="1" stopColor="#7c3aed"/>
                </linearGradient>
            </defs>
            <path d="M10 40 A24 24 0 0 1 30 8" fill="none" stroke="#1e3a8a" strokeWidth="2.2" strokeLinecap="round"/>
            <path d="M16 50 L30 14 H36 L50 50 H42 L38.5 40.5 H27.5 L24 50 Z M29.8 34 H36.2 L33 24.5 Z"
                  fill={`url(#${gradient})` } fillRule="evenodd"/>
            <path d="M16 50 C 26 41, 38 41, 47 45" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity=".85"/>
            <path d="M50 6 L52.2 12 L58.2 14.2 L52.2 16.4 L50 22.4 L47.8 16.4 L41.8 14.2 L47.8 12 Z" fill="#7c3aed"/>
            <path d="M40 57 H49 L54 52 H58" fill="none" stroke="#7c3aed" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
            <circle cx="60" cy="52" r="1.8" fill="none" stroke="#7c3aed" strokeWidth="1.5"/>
            <circle cx="38" cy="57" r="1.8" fill="none" stroke="#7c3aed" strokeWidth="1.5"/>
        </svg>
    );
};
