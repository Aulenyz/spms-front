import {CenterModal} from "../shared/CenterModal.tsx";

type Props = {isOpen: boolean; onKeep: VoidFunction; onDiscard: VoidFunction};

/** Aviso antes de cerrar un formulario con cambios sin guardar. */
export const DiscardChangesDialog = ({isOpen, onKeep, onDiscard}: Props) => (
    <CenterModal title="Hay cambios sin guardar" description="Si cierras ahora se pierden." isOpen={isOpen} onClose={onKeep} className="max-w-md">
        <div className="flex flex-wrap justify-end gap-2">
            <button type="button" className="btn btn-sm" onClick={onKeep}>Seguir editando</button>
            <button type="button" className="btn btn-sm btn-danger" onClick={onDiscard}>Descartar cambios</button>
        </div>
    </CenterModal>
);
