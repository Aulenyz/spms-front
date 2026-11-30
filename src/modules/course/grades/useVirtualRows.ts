import {useCallback, useState, UIEvent} from "react";

/**
 * Ventana de filas para tablas largas con altura de fila fija: solo se dibujan las visibles (más un margen)
 * y el resto se reemplaza por filas espaciadoras. Por debajo de `threshold` filas se dibuja todo.
 */
export const useVirtualRows = (count: number, {rowHeight, viewportHeight, overscan = 6, threshold = 40}: {
    rowHeight: number;
    viewportHeight: number;
    overscan?: number;
    threshold?: number;
}) => {
    const [scrollTop, setScrollTop] = useState(0);
    const onScroll = useCallback((event: UIEvent<HTMLElement>) => setScrollTop(event.currentTarget.scrollTop), []);
    const virtual = count > threshold;
    if (!virtual) return {virtual, start: 0, end: count, padTop: 0, padBottom: 0, onScroll, viewportHeight};
    const start = Math.max(0, Math.floor(scrollTop / rowHeight) - overscan);
    const end = Math.min(count, Math.ceil((scrollTop + viewportHeight) / rowHeight) + overscan);
    return {virtual, start, end, padTop: start * rowHeight, padBottom: (count - end) * rowHeight, onScroll, viewportHeight};
};
