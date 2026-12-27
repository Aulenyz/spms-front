export const parseDate = (input: string) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input);
    if (m) {
        const [, y, mo, d] = m;
        return new Date(Number(y), Number(mo) - 1, Number(d));
    }
    return new Date(input);
};

export const dateFmt = new Intl.DateTimeFormat('es-DO', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
});

export const formatDisplayDate = (s: string) => {
    const d = parseDate(s);
    if (isNaN(d.getTime())) return s;
    return dateFmt.format(d).replace(',', '');
};

/** "24 de agosto", sin desfase por zona horaria para fechas `yyyy-MM-dd`. */
export const formatDayAndMonth = (value: string) =>
    parseDate(value).toLocaleDateString("es-DO", {day: "numeric", month: "long"});
