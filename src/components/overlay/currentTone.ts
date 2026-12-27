/** Los diálogos se montan fuera del contenido de la página, así que toman de él el color del módulo. */
export const currentTone = () => document.getElementById("content")?.dataset.tone;
