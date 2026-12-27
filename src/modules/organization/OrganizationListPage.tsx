import {useCallback, useState} from "react";
import {keepPreviousData, useQuery, useQueryClient} from "@tanstack/react-query";
import {Link} from "react-router-dom";
import {queryKeys} from "../../app/query/queryKeys.ts";
import {Page, Pagination} from "../../domain/filters/Page.ts";
import {Organization} from "../../domain/model/organization/Organization.ts";
import {OrganizationAdminService} from "../../services/organization/OrganizationAdminService.ts";
import {Pager} from "../../components/io/input/Pager.tsx";
import {PageHeader} from "../../components/ui/layout/PageHeader.tsx";
import {DataTableCard} from "../../components/ui/data/DataTableCard.tsx";
import {TableState} from "../../components/ui/data/TableState.tsx";
import {StatusDot} from "../../components/ui/data/StatusDot.tsx";
import {TableDetailAction} from "../../components/ui/data/TableDetailAction.tsx";
import {LeftModal} from "../../components/shared/LeftModal.tsx";
import {OrganizationForm} from "./OrganizationForm.tsx";
import {OrganizationBreadcrumb} from "./OrganizationBreadcrumb.tsx";
import {OrganizationFilter} from "../../domain/filters/organization/OrganizationFilter.tsx";
import {resolveLogo} from "../shared/main/navbarUtils.ts";

const service = OrganizationAdminService.instance;
const EMPTY_PAGE: Page<Organization> = Pagination.empty<Organization>();

export const OrganizationListPage = () => {
    const [pagination, setPagination] = useState(Pagination.first);
    const queryClient = useQueryClient();
    const [showModal, setShowModal] = useState(false);
    const [filters, setFilters] = useState<Record<string, string>>({});
    const {data: organizations = EMPTY_PAGE, isPending, isError, error, refetch} = useQuery({
        queryKey: queryKeys.organizations.list({filters, pagination}),
        queryFn: ({signal}) => service.withSignal(signal).getAll(filters, pagination) as Promise<Page<Organization>>,
        placeholderData: keepPreviousData,
    });

    const refresh = () => {
        setShowModal(false);
        void queryClient.invalidateQueries({queryKey: queryKeys.organizations.all});
    };
    const handleFilter = useCallback((nextFilters: Record<string, string>) => {
        setFilters(nextFilters);
        setPagination((current) => ({...current, page: 0}));
    }, []);

    return (
        <div className="space-y-6">
            <PageHeader
                title="Listado de organizaciones"
                description="Gestiona las organizaciones globales disponibles en el sistema."
            />

            <OrganizationBreadcrumb onCreate={() => setShowModal(true)}/>

            <DataTableCard
                title="Organizaciones"
                description="Consulta organizaciones activas e inactivas y administra sus datos."
                filters={<OrganizationFilter onFilter={handleFilter}/>}
                footer={<Pager onChange={(page) => setPagination((current) => ({...current, page}))}
                               onPageSizeChange={(size) => setPagination((current) => ({...current, page: 0, size}))}
                               page={organizations}/>}
            >
                <table className="table-shell" aria-busy={isPending || undefined}>
                    <caption className="sr-only">Listado de organizaciones</caption>
                    <thead>
                    <tr>
                        <th scope="col">Organización</th>
                        <th scope="col">Documento</th>
                        <th scope="col">Estado</th>
                        <th scope="col"><span className="sr-only">Acciones</span></th>
                    </tr>
                    </thead>
                    <tbody>
                    <TableState colSpan={4}
                                loading={isPending}
                                failed={isError && organizations.content.length === 0}
                                error={error}
                                onRetry={() => void refetch()}
                                errorTitle="No se pudieron cargar las organizaciones"
                                empty={!isPending && !isError && organizations.content.length === 0}
                                emptyTitle="No hay organizaciones para mostrar"
                                emptyDescription="Prueba otros filtros o crea una nueva organización."
                                icon="fa-building"/>

                    {organizations.content.map((organization) => {
                        const logo = resolveLogo(organization.logo);
                        return (
                            <tr key={organization.id}>
                                <td>
                                    <Link to={`/organizations/${organization.id}`} className="flex items-center gap-3">
                                        <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line bg-surface-soft">
                                            {logo
                                                ? <img src={logo} alt="" className="h-full w-full object-cover"/>
                                                : <i className="fa fa-building" aria-hidden="true"/>}
                                        </span>
                                        <strong>{organization.name}</strong>
                                    </Link>
                                </td>
                                <td>{organization.document}</td>
                                <td>
                                    <StatusDot tone={organization.active ? "success" : "muted"}>
                                        {organization.active ? "Activa" : "Inactiva"}
                                    </StatusDot>
                                </td>
                                <td className="text-right">
                                    <TableDetailAction to={`/organizations/${organization.id}`} state={{organization}}/>
                                </td>
                            </tr>
                        );
                    })}
                    </tbody>
                </table>
            </DataTableCard>

            <LeftModal title="Nueva organización" isOpen={showModal} onClose={refresh} className="w-[min(420px,100vw)] h-full z-[9999]">
                <OrganizationForm initial={null} onSaved={refresh} onCancel={refresh}/>
            </LeftModal>
        </div>
    );
};
