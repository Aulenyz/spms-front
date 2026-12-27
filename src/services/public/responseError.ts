/** Error de una respuesta fallida de la API: su estado HTTP y el mensaje legible que envía. */
export const responseError = async (response: Response) => {
    const text = await response.text();
    let body: {message?: string} = {message: text.trimStart().startsWith("<") ? "" : text};
    try {
        body = JSON.parse(text) as typeof body;
    } catch {
        // No es JSON: se conserva el texto.
    }
    return {...body, status: response.status, message: body?.message || response.statusText};
};
