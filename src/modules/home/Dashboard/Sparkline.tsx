import {useId} from "react";

/** La forma de una serie, sin ejes: acompaña a la cifra, que es la que informa. */
export const Sparkline = ({values}: {values: (number | null)[]}) => {
    const fill = useId();
    const points = values.filter((value): value is number => value !== null);
    if (points.length < 2) return null;
    const [low, high] = [Math.min(...points), Math.max(...points)];
    const line = points
        .map((value, index) => `${(index / (points.length - 1)) * 100},${high === low ? 16 : 29 - ((value - low) / (high - low)) * 26}`)
        .join(" L");
    return (
        <svg viewBox="0 0 100 32" preserveAspectRatio="none" className="h-10 w-full" aria-hidden="true">
            <defs>
                <linearGradient id={fill} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#fff" stopOpacity="0.35"/>
                    <stop offset="100%" stopColor="#fff" stopOpacity="0"/>
                </linearGradient>
            </defs>
            <path d={`M${line} L100,32 L0,32 Z`} fill={`url(#${fill})`}/>
            <path d={`M${line}`} fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
        </svg>
    );
};
