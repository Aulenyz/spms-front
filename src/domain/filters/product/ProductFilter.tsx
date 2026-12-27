import {useCallback, useMemo, useState} from "react";
import {useQuery} from "@tanstack/react-query";
import {FilterBar, FilterDropdown, SearchInput} from "../../../components/ui/data/FilterBar.tsx";
import {SearchSelect} from "../../../components/io/input/SearchSelect.tsx";
import {SelectOption} from "../../../components/io/output/Select.tsx";
import {Pagination} from "../Page.ts";
import {
    ProductStatus,
    ProductStatusLabel,
    RecurrenceType,
} from "../../model/product/Product.ts";
import {ProductCategoryService} from "../../../services/product/ProductCategoryService.ts";
import {queryKeys} from "../../../app/query/queryKeys.ts";
import {useFilterEmitter} from "../../../hooks/useFilterEmitter.ts";
import {PRODUCT_FILTER_DEFAULTS, ProductFilterValues} from "./productFilterDefaults.ts";

export type {ProductFilterValues} from "./productFilterDefaults.ts";

const productCategoryService = ProductCategoryService.instance;

const statusOptions: {value: ProductStatus | ""; description: string}[] = [
    {value: "", description: "Todos los estados"},
    ...Object.values(ProductStatus).map((status) => ({value: status, description: ProductStatusLabel[status]})),
];

const chargeModeOptions: {value: RecurrenceType | ""; description: string}[] = [
    {value: "", description: "Todos los cobros"},
    {value: RecurrenceType.NONE, description: "Pago único"},
    {value: RecurrenceType.MONTHLY, description: "Recurrente"},
];

export const ProductFilter = ({
    onFilter,
}: {
    onFilter: (filters: ProductFilterValues, pagination: Pick<Pagination, "field" | "order">) => void;
}) => {
    const [categoryTerm, setCategoryTerm] = useState("");
    const [values, setValues] = useState<ProductFilterValues>(PRODUCT_FILTER_DEFAULTS);

    const {data: categoryPage} = useQuery({
        queryKey: [...queryKeys.categories.all, "search", {term: categoryTerm, active: true}],
        queryFn: ({signal}) => productCategoryService.withSignal(signal).search({term: categoryTerm, active: true}, Pagination.ofSize(12)),
        meta: {silent: true},
    });
    const categoryOptions: SelectOption[] = useMemo(() => [
        {value: "", description: "Todas las categorías"},
        ...(categoryPage?.content ?? []).map((category) => ({
            value: category.id ?? category.code,
            description: `${category.code} · ${category.name}`,
        })),
    ], [categoryPage]);

    const emit = useCallback(
        (next: ProductFilterValues) => onFilter(next, {field: next.field, order: next.order}),
        [onFilter],
    );
    useFilterEmitter(values, emit, 300);

    const setField = <K extends keyof ProductFilterValues>(key: K, value: ProductFilterValues[K]) => {
        setValues((current) => ({...current, [key]: value}));
    };

    return (
        <FilterBar>
            <FilterDropdown text="Estado" value={values.status ?? ""} options={statusOptions} wide portal
                            onChange={(value) => setField("status", value || undefined)}/>
            <div className="w-full sm:w-[200px]">
                <SearchSelect text="Categoría" hasError={false} value={values.categoryId} options={categoryOptions} portal
                              onSearch={setCategoryTerm}
                              onSelect={(value) => setField("categoryId", value ? Number(value) : undefined)}/>
            </div>
            <FilterDropdown text="Cobro" value={values.chargeMode ?? ""} options={chargeModeOptions} wide portal
                            onChange={(value) => setField("chargeMode", value || undefined)}/>
            <SearchInput placeholder="Nombre o código" value={values.term}
                         onChange={(event) => setField("term", event.target.value)}/>
        </FilterBar>
    );
};
