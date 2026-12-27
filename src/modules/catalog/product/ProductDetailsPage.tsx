import {useEffect, useState} from "react";
import {useBillingSettings} from "../../billing/useBillingSettings.ts";
import {useQueryClient} from "@tanstack/react-query";
import {queryKeys} from "../../../app/query/queryKeys.ts";
import {useParams} from "react-router-dom";
import {toast} from "react-toastify";
import {
    dateRangeLabel,
    formatTaxRate,
    frequencyLabel,
    limitLabel,
    MAX_PRICE,
    MAX_PRICE_MESSAGE,
    ProductDetails,
    ProductPriceHistory,
    ProductStatus,
    ProductStatusLabel,
    ProductTypeLabel,
    RecurrenceType,
} from "../../../domain/model/product/Product.ts";
import {ProductForm} from "./ProductForm.tsx";
import {useAuthContext} from "../../../contexts/AuthContext.tsx";
import {AuthorityKey} from "../../../domain/model/user/authorities.ts";
import {ProductService} from "../../../services/product/ProductService.ts";
import {EmptyState} from "../../../components/ui/feedback/EmptyState.tsx";
import {TableState} from "../../../components/ui/data/TableState.tsx";
import {Button} from "../../../components/ui/Button.tsx";
import {FormField} from "../../../components/forms/FormField.tsx";
import {FormFooter} from "../../../components/forms/FormFooter.tsx";
import {FormIntro} from "../../../components/forms/FormIntro.tsx";
import {LeftModal} from "../../../components/shared/LeftModal.tsx";
import {ConfirmDialog} from "../../../components/overlay/ConfirmDialog.tsx";
import {LoadingContent} from "../../../components/io/output/LoadingContent.tsx";
import {DetailHeader} from "../../../components/ui/detail/DetailHeader.tsx";
import {DetailSection} from "../../../components/ui/detail/DetailSection.tsx";
import {InfoList} from "../../../components/ui/detail/InfoList.tsx";
import {Badge, StatusBadge} from "../../../components/ui/detail/StatusBadge.tsx";
import {LoadError} from "../../../components/ui/feedback/LoadError.tsx";
import {apiErrorDetail, isNotFound} from "../../../utils/apiError.ts";

const productService = ProductService.instance;

const currency = new Intl.NumberFormat("es-DO", {
    style: "currency",
    currency: "DOP",
    minimumFractionDigits: 2,
});

const dateTime = new Intl.DateTimeFormat("es-DO", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
});

const getApiErrorMessage = (error: unknown) => {
    if (typeof error !== "object" || error === null) return null;
    const message = (error as {message?: unknown}).message;
    return typeof message === "string" && message.trim() ? message : null;
};

const sortPriceHistory = (prices: ProductPriceHistory[] = []) => {
    return [...prices].sort((a, b) => {
        const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return bTime - aTime;
    });
};

export const ProductDetailsPage = () => {
    const {id} = useParams<{id: string}>();
    const queryClient = useQueryClient();
    const [product, setProduct] = useState<ProductDetails | null>(null);
    const [loadError, setLoadError] = useState<unknown>(null);
    const [attempt, setAttempt] = useState(0);
    const [loading, setLoading] = useState(true);
    const [newPrice, setNewPrice] = useState("");
    const [changeReason, setChangeReason] = useState("");
    const [priceError, setPriceError] = useState<string>();
    const [savingPrice, setSavingPrice] = useState(false);
    const [confirmingInactive, setConfirmingInactive] = useState(false);
    const [showPriceForm, setShowPriceForm] = useState(false);
    const [showEditForm, setShowEditForm] = useState(false);
    const [updatingStatus, setUpdatingStatus] = useState(false);
    const {hasAuthority} = useAuthContext();
    const {taxesEnabled} = useBillingSettings();
    const canEdit = hasAuthority(AuthorityKey.CATALOG_EDIT);

    const reload = async (productId: number) => {
        setProduct(await productService.getProduct(productId));
        void queryClient.invalidateQueries({queryKey: queryKeys.products.all});
    };

    const toggleStatus = async () => {
        if (!product) return;
        const next = product.status === ProductStatus.ACTIVE ? ProductStatus.INACTIVE : ProductStatus.ACTIVE;
        setUpdatingStatus(true);
        try {
            await productService.updateStatus(product.id, next);
            await reload(product.id);
            toast.success(next === ProductStatus.ACTIVE ? "Concepto activado con éxito." : "Concepto inactivado con éxito.");
        } catch (error) {
            toast.error(getApiErrorMessage(error) ?? "No se pudo cambiar el estado.");
        } finally {
            setConfirmingInactive(false);
            setUpdatingStatus(false);
        }
    };

    useEffect(() => {
        if (!id) return;
        setLoading(true);
        setLoadError(null);
        productService
            .getProduct(id)
            .then(setProduct)
            .catch((error) => {
                setProduct(null);
                setLoadError(error);
            })
            .finally(() => setLoading(false));
    }, [id, attempt]);

    useEffect(() => {
        setNewPrice(product?.price != null ? String(product.price) : "");
        setChangeReason("");
    }, [product?.id, product?.price]);

    const openPriceForm = () => {
        setNewPrice(product?.price != null ? String(product.price) : "");
        setChangeReason("");
        setPriceError(undefined);
        setShowPriceForm(true);
    };

    const handlePriceUpdate = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!product?.id || savingPrice) return;

        const price = Number(newPrice);
        const reason = changeReason.trim();

        if (!Number.isFinite(price) || price <= 0) {
            setPriceError("Indica un precio válido mayor que cero.");
            return;
        }
        if (price > MAX_PRICE) {
            setPriceError(MAX_PRICE_MESSAGE);
            return;
        }
        if (Math.round(price * 100) / 100 !== price) {
            setPriceError("Usa como máximo dos decimales.");
            return;
        }

        if (price === Number(product.price)) {
            toast.info("Es el mismo precio que ya tiene; no hay cambios que guardar.");
            return;
        }

        setSavingPrice(true);
        try {
            const updated = await productService.updatePrice(product.id, {
                price,
                ...(reason ? {reason} : {}),
            });
            setProduct((current) => current ? {...current, ...updated} : current);
            await reload(product.id);
            setShowPriceForm(false);
            toast.success("Precio actualizado con éxito.");
        } catch (error) {
            toast.error(apiErrorDetail(error, "No se pudo actualizar el precio."));
        } finally {
            setSavingPrice(false);
        }
    };

    if (loading) return <LoadingContent loading className="py-16"/>;

    if (!product) {
        return loadError && !isNotFound(loadError)
            ? <LoadError title="No se pudo cargar el concepto" error={loadError} onRetry={() => setAttempt((value) => value + 1)}/>
            : <EmptyState title="Concepto no encontrado" description="Vuelve al listado e intenta nuevamente." icon="fa-box-open"/>;
    }

    const prices = sortPriceHistory(product.prices);

    return (
        <div className="space-y-4">
            <DetailHeader
                backTo="/catalog/products"
                backLabel="Volver"
                avatar={product.name}
                title={product.name}
                subtitle={product.code ? `Código ${product.code}` : undefined}
                badges={<>
                    <StatusBadge active={product.status === ProductStatus.ACTIVE}
                                 activeLabel={ProductStatusLabel[ProductStatus.ACTIVE]}
                                 inactiveLabel={ProductStatusLabel[product.status] ?? product.status}/>
                    {product.systemKey && <Badge><i className="fa fa-lock"/>Del sistema</Badge>}
                    {!(Number(product.price) > 0) && <Badge><i className="fa fa-triangle-exclamation text-[var(--warning)]"/>Sin precio</Badge>}
                </>}
                actions={canEdit && <>
                    {!product.systemKey && (
                        <Button variant="secondary" size="sm" disabled={updatingStatus}
                                leadingIcon={product.status === ProductStatus.ACTIVE ? "fa-circle-pause" : "fa-circle-check"}
                                onClick={() => product.status === ProductStatus.ACTIVE ? setConfirmingInactive(true) : void toggleStatus()}>
                            {product.status === ProductStatus.ACTIVE ? "Inactivar" : "Activar"}
                        </Button>
                    )}
                    <Button variant="secondary" size="sm" leadingIcon="fa-pen" onClick={() => setShowEditForm(true)}>
                        Editar concepto
                    </Button>
                    <Button size="sm" leadingIcon="fa-tag" onClick={openPriceForm}>
                        Cambiar precio
                    </Button>
                </>}
            />

            <DetailSection title="Información">
                <InfoList columns={3} items={[
                    {label: "Precio actual", value: currency.format(product.price ?? 0)},
                    {label: "Categoría", value: product.category?.name},
                    {label: "Tipo", value: ProductTypeLabel[product.type] ?? product.type},
                    ...(taxesEnabled ? [{label: "Impuesto", value: formatTaxRate(product.taxCategory)}] : []),
                    {label: "Descripción", value: product.description, full: true},
                ]}/>
            </DetailSection>

            <DetailSection title="Cómo se cobra">
                <InfoList columns={3} items={[
                    {label: "Frecuencia", value: frequencyLabel(product)},
                    ...(product.chargeMode !== RecurrenceType.NONE
                        ? [{label: "Día de pago", value: product.rule?.billingDay ? `Día ${product.rule.billingDay} de cada mes` : undefined},
                            {label: "Facturación", value: product.rule?.autoCharge ? "Automática a todos los inscritos" : "Manual"}]
                        : []),
                    {label: "Período de cobro", value: dateRangeLabel(product.rule)},
                    {label: "Límite por estudiante", value: limitLabel(product.rule)},
                ]}/>
            </DetailSection>

            <DetailSection title="Historial de precios" flush className="[&>div]:relative [&>div]:overflow-x-auto">
                <table className="table-shell">
                    <caption className="sr-only">Historial de precios de {product.name}</caption>
                    <thead>
                    <tr>
                        <th scope="col">Fecha</th>
                        <th scope="col" className="text-right">Precio anterior</th>
                        <th scope="col" className="text-right">Precio nuevo</th>
                        <th scope="col">Usuario</th>
                        <th scope="col">Razón</th>
                    </tr>
                    </thead>
                    <tbody>
                    <TableState colSpan={5} empty={prices.length === 0} emptyTitle="Sin cambios de precio"
                                emptyDescription="Aquí aparecerán los cambios de precio de este concepto." icon="fa-clock-rotate-left"/>
                    {prices.map((price) => (
                        <tr key={price.id}>
                            <td className="whitespace-nowrap"><strong>{price.createdAt ? dateTime.format(new Date(price.createdAt)) : "—"}</strong></td>
                            <td className="whitespace-nowrap text-right">{currency.format(price.oldPrice ?? 0)}</td>
                            <td className="whitespace-nowrap text-right font-semibold">{currency.format(price.newPrice ?? 0)}</td>
                            <td>{price.user?.name || price.user?.username || price.user?.email || "Sistema"}</td>
                            <td><span className="block min-w-[12rem] whitespace-normal break-words">{price.changeReason?.trim() || "—"}</span></td>
                        </tr>
                    ))}
                    </tbody>
                </table>
            </DetailSection>

            <LeftModal title="Editar concepto" isOpen={showEditForm} onClose={() => setShowEditForm(false)}
                       className="w-[min(420px,100vw)]">
                <ProductForm product={product} onDone={() => setShowEditForm(false)}
                             onSaved={() => void reload(product.id)}/>
            </LeftModal>

            <ConfirmDialog isOpen={confirmingInactive} title={`Inactivar ${product.name}`}
                           description="Dejará de estar disponible para nuevos cobros. Puedes activarlo de nuevo."
                           confirmLabel="Inactivar" loading={updatingStatus}
                           onConfirm={() => void toggleStatus()} onCancel={() => setConfirmingInactive(false)}/>

            <LeftModal title="Cambiar precio" isOpen={showPriceForm} onClose={() => setShowPriceForm(false)}
                       className="w-[min(420px,100vw)]">
                <form noValidate className="flex h-full min-h-0 flex-col" onSubmit={handlePriceUpdate}>
                    <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 pb-4 pt-4">
                        <FormIntro icon="fa-tag">
                            Precio actual: <strong className="text-[var(--text-primary)]">{currency.format(product.price ?? 0)}</strong>.
                            El cambio queda en el historial de precios.
                        </FormIntro>

                        <FormField label="Nuevo precio" required error={priceError}>
                            <input
                                autoFocus
                                className="input input-sm"
                                min="0.01"
                                max={MAX_PRICE}
                                step="0.01"
                                type="number"
                                value={newPrice}
                                onChange={(event) => {
                                    setNewPrice(event.target.value);
                                    setPriceError(undefined);
                                }}
                                placeholder="0.00"
                                disabled={savingPrice}
                            />
                        </FormField>

                        <FormField label="Razón del cambio (opcional)" hint="Máximo 160 caracteres">
                            <textarea
                                className="textarea min-h-[140px] resize-none"
                                maxLength={160}
                                value={changeReason}
                                onChange={(event) => setChangeReason(event.target.value)}
                                placeholder="Ej.: ajuste por nueva tarifa del período"
                                disabled={savingPrice}
                            />
                        </FormField>
                    </div>

                    <FormFooter onCancel={() => setShowPriceForm(false)} pending={savingPrice}/>
                </form>
            </LeftModal>
        </div>
    );
};
