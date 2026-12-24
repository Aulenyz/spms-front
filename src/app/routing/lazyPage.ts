import {ComponentType, lazy, LazyExoticComponent} from "react";
import {loadWithRecovery} from "./chunkRecovery.ts";

/**
 * `React.lazy` para módulos con export nombrado:

 * Si el chunk no se puede descargar (por ejemplo, tras un despliegue nuevo) reintenta y recarga la página una vez.
 * `const ListStudentPage = lazyPage(() => import("./ListStudentPage.tsx"), "ListStudentPage");`
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const lazyPage = <M extends Record<K, ComponentType<any>>, K extends keyof M & string>(
    loader: () => Promise<M>,
    name: K,
): LazyExoticComponent<M[K]> => lazy(() => loadWithRecovery(loader).then((module) => ({default: module[name]})));
