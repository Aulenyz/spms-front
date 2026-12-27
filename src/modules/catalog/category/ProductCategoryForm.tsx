import {yupResolver} from "@hookform/resolvers/yup";
import {useEffect, useState} from "react";
import {useForm} from "react-hook-form";
import {toast} from "react-toastify";
import {ProductCategory, ProductCategoryFormValues} from "../../../domain/model/product/ProductCategory.ts";
import {ProductCategorySchema} from "../../../schemas/ProductCategorySchema.ts";
import {ProductCategoryService} from "../../../services/product/ProductCategoryService.ts";
import {apiErrorDetail} from "../../../utils/apiError.ts";
import {FormField} from "../../../components/forms/FormField.tsx";
import {FormFooter} from "../../../components/forms/FormFooter.tsx";
import {FormIntro} from "../../../components/forms/FormIntro.tsx";
import {ConfirmDialog} from "../../../components/overlay/ConfirmDialog.tsx";

const productCategoryService = ProductCategoryService.instance;

export const ProductCategoryForm = ({
                                        initial,
                                        onDone,
                                        onSaved,
                                    }: {
    initial?: ProductCategory | null;
    onDone: () => void;
    onSaved?: () => void;
}) => {
    const [submitting, setSubmitting] = useState(false);
    // Valores a la espera de confirmar que la categoría se inactiva
    const [deactivating, setDeactivating] = useState<ProductCategoryFormValues | null>(null);
    const {
        register,
        handleSubmit,
        reset,
        setError,
        setValue,
        watch,
        formState: {errors, isValid},
    } = useForm<ProductCategoryFormValues>({
        resolver: yupResolver(ProductCategorySchema),
        defaultValues: {
            code: "",
            name: "",
            description: "",
            active: true,
        },
        mode: "onChange",
    });

    const isEdit = Boolean(initial?.id);
    const active = watch("active");

    useEffect(() => {
        reset({
            code: initial?.code ?? "",
            name: initial?.name ?? "",
            description: initial?.description ?? "",
            active: initial?.active ?? true,
        });
    }, [initial, reset]);

    const submit = async (values: ProductCategoryFormValues) => {
        if (submitting) return;
        setSubmitting(true);

        try {
            const payload: ProductCategoryFormValues = {
                code: values.code.trim(),
                name: values.name.trim(),
                description: values.description.trim(),
                active: values.active,
            };

            const [codeExists, nameExists] = await Promise.all([
                productCategoryService.existsByCode(payload.code, initial?.id),
                productCategoryService.existsByName(payload.name, initial?.id),
            ]);

            if (codeExists) {
                setError("code", {message: "Ya existe una categoría con este código."});
            }
            if (nameExists) {
                setError("name", {message: "Ya existe una categoría con este nombre."});
            }
            if (codeExists || nameExists) return;

            if (isEdit && initial?.id) {
                await productCategoryService.updateCategory(initial.id, payload);
                toast.success("Categoría actualizada con éxito.");
            } else {
                const {code, name, description} = payload;
                await productCategoryService.createCategory({code, name, description});
                toast.success("Categoría creada con éxito.");
            }

            onSaved?.();
            onDone();
        } catch (error) {
            toast.error(apiErrorDetail(error, `No se pudo ${isEdit ? "actualizar" : "crear"} la categoría.`));
        } finally {
            setSubmitting(false);
            setDeactivating(null);
        }
    };

    const confirmOrSubmit = (values: ProductCategoryFormValues) => {
        if (initial?.active && !values.active) setDeactivating(values);
        else void submit(values);
    };

    return (
        <>
            <form className="flex h-full min-h-0 flex-col" onSubmit={handleSubmit(confirmOrSubmit)}>
                <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 pb-4 pt-4">
                    <FormIntro icon={isEdit ? "fa-pen-to-square" : "fa-folder-plus"}>
                        El código será completado con ceros a la izquierda por el sistema.
                    </FormIntro>

                    <FormField label="Código" required error={errors.code?.message}>
                        <input
                            className="input input-sm w-full"
                            inputMode="numeric"
                            maxLength={6}
                            placeholder="Ej: 25"
                            {...register("code", {
                                onChange: (event) => {
                                    event.target.value = event.target.value.replace(/\D/g, "").slice(0, 6);
                                },
                            })}
                        />
                    </FormField>

                    <FormField label="Nombre" required error={errors.name?.message}>
                        <input className="input input-sm w-full" maxLength={64} placeholder="Nombre de la categoría" {...register("name")}/>
                    </FormField>

                    <FormField label="Descripción (opcional)" hint="Máximo 255 caracteres" error={errors.description?.message}>
                        <textarea
                            className="textarea min-h-[140px] resize-none"
                            maxLength={255}
                            placeholder="Describe el propósito de esta categoría"
                            {...register("description")}
                        />
                    </FormField>

                    {isEdit && (
                        <label className="flex items-start gap-3 rounded-xl border p-3" style={{borderColor: "var(--border-soft)"}}>
                            <input type="checkbox" className="checkbox checkbox-sm checkbox-primary mt-0.5" checked={active}
                                   onChange={(event) => setValue("active", event.target.checked, {shouldValidate: true, shouldDirty: true})}/>
                            <span>
                                <strong className="block text-sm" style={{color: "var(--text-primary)"}}>Categoría activa</strong>
                                <span className="text-xs" style={{color: "var(--text-secondary)"}}>
                                    Define si estará disponible para organizar conceptos de pago.
                                </span>
                            </span>
                        </label>
                    )}
                </div>

                <FormFooter onCancel={onDone} pending={submitting} disabled={!isValid}/>
            </form>

            <ConfirmDialog isOpen={Boolean(deactivating)} title={`Inactivar ${initial?.name ?? "categoría"}`}
                           description="Dejará de estar disponible para organizar conceptos de pago. Puedes activarla de nuevo."
                           confirmLabel="Inactivar" loading={submitting}
                           onConfirm={() => deactivating && void submit(deactivating)} onCancel={() => setDeactivating(null)}/>
        </>
    );
};
