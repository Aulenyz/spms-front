import {isNil, omitBy} from "./lang.ts";
import {KeyValue, Optional, PlainValue} from "../domain/types/steoreotype.ts";

const routeSeparator: string = '/';
const predicate = (v: Optional<PlainValue>) => isNil(v);

export const joinURLParts = (baseURL: string, ...parts: string[]): string => {
    const partMapped = parts.join('/');
    return baseURL + partMapped.replaceAll("//", '/');
}

export const getURI = (baseURL?: string, params?: KeyValue): string => {
    const queryParams = JSON.parse(JSON.stringify(omitBy(params, predicate)));
    const query: string = new URLSearchParams(queryParams).toString();
    if (query) {
        return baseURL?.includes('?') ? `${baseURL}&${query}` : `${baseURL}?${query}`;
    }
    return baseURL || '';
};


export const getParams = <T, >(object: T) => {
    return JSON.parse(JSON.stringify(omitBy(object as object, predicate)))
}

export const rootURI = (...routes: Array<PlainValue>) => {
    return routeSeparator.concat(routes.join(routeSeparator));
}



/** La API rechaza estos caracteres dentro de la ruta, también codificados. */
const UNSAFE_IN_PATH = /[/\\;%]|^\.{1,2}$/;

/** Texto libre como segmento de una ruta; `undefined` si la API no lo admite ahí. */
export const pathSegment = (value: string): string | undefined => {
    const text = value.trim();
    return UNSAFE_IN_PATH.test(text) ? undefined : encodeURIComponent(text);
};
