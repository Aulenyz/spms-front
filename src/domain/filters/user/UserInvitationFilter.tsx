import {useForm, useWatch} from "react-hook-form";
import {useEffect, useMemo, useRef} from "react";
import {useFilterEmitter} from "../../../hooks/useFilterEmitter.ts";
import {InvitationStatus} from "../../model/user/user.ts";
import {FilterBar, FilterDropdown, SearchInput} from "../../../components/ui/data/FilterBar.tsx";

const statusOptions: { value: InvitationStatus | ""; description: string }[] = [
    {description: 'Todos los estados', value: ''},
    {description: 'Aceptada', value: InvitationStatus.ACCEPTED},
    {description: 'Pendiente', value: InvitationStatus.PENDING},
    {description: 'Cancelada', value: InvitationStatus.CANCELLED},
];

export type UserInvitationFilterFormValue = {
    status: InvitationStatus | "";
    email: string;
}

export const UserInvitationFilter = (props: { onFilter: (value: Record<string, string>) => void }) => {

    const {register, control, setValue} = useForm<UserInvitationFilterFormValue>({
        defaultValues: {status: '', email: ''},
    });

    const [status, email] = useWatch({control, name: ['status', 'email']});

    // Al cambiar el estado se limpia la búsqueda (no en el montaje).
    const mounted = useRef(false);
    useEffect(() => {
        if (!mounted.current) {
            mounted.current = true;
            return;
        }
        setValue('email', '');
    }, [status, setValue]);

    const filters = useMemo(() => {
        const value: Record<string, string> = {};
        if (status) value.status = status;
        // Criterio vacío no se envía: equivale al filtro inicial de la página.
        if (email) value.email = email;
        return value;
    }, [status, email]);

    useFilterEmitter(filters, props.onFilter);

    return (
        <FilterBar>
            <FilterDropdown text="Estado" value={status} options={statusOptions}
                            onChange={(value) => setValue("status", value)}/>
            <SearchInput placeholder="Buscar por correo" {...register('email')}/>
        </FilterBar>
    );
};
