import {SyntheticEvent} from "react";
import defaultAvatar from "./default-avatar.svg";

/** Avatar de usuarios sin foto (empaquetado con Vite; no depende de una carpeta public/). */
export const DEFAULT_AVATAR: string = defaultAvatar;

/** `onError` de una foto de perfil: si no carga, muestra el avatar genérico. */
export const showDefaultAvatar = (event: SyntheticEvent<HTMLImageElement>) => {
    const image = event.currentTarget;
    if (!image.src.endsWith(DEFAULT_AVATAR)) image.src = DEFAULT_AVATAR;
};
