import {ConfirmDialog} from "./ConfirmDialog.tsx";

type Props = {isOpen: boolean; onKeep: VoidFunction; onDiscard: VoidFunction};

/** Aviso antes de cerrar un formulario con cambios sin guardar. */
export const DiscardChangesDialog = ({isOpen, onKeep, onDiscard}: Props) => (
    <ConfirmDialog isOpen={isOpen} title="Hay cambios sin guardar" description="Si cierras ahora se pierden."
                   cancelLabel="Seguir editando" confirmLabel="Descartar cambios" onCancel={onKeep} onConfirm={onDiscard}/>
);
