import {
  ButtonAdd,
  ButtonRemove,
} from '@house-of-wizard/shared/components/block/common/button-action'
import { FieldError } from '@house-of-wizard/shared/components/ui/field'
import { useAppForm } from '@house-of-wizard/shared/hooks/form'
import { useSelectOptions } from '@house-of-wizard/shared/hooks/use-select-options'
import { discountedPrice } from '@house-of-wizard/shared/lib/currency'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'

import type { Models } from '@/lib/api/models'

import { useSaveRecord } from '@/hooks/use-save-record'
import { WebinarPlanFormSchema, type WebinarPlanFormValues } from '@/lib/api/dtos/webinar'
import { queries } from '@/lib/api/queries'
import { batchLabel } from '@/lib/labels'

import type { RecordFormProps } from '../../common/record-actions'

import RecordFormDialog from '../../common/record-form-dialog'

function formValues(record?: Models.WebinarPlan): WebinarPlanFormValues {
  return {
    webinar_batch_id: record?.webinar_batch_id ?? '',
    title: record?.title ?? '',
    description: record?.description ?? '',
    discount: record?.discount ?? 0,
    base_price: record?.base_price ?? 0,
    selling_price: record?.selling_price ?? 0,
    features: record?.features ?? [{ text: '' }],
    is_active: record?.is_active ?? true,
  }
}

export default function WebinarPlanForm({
  record,
  onOpenChange,
}: RecordFormProps<Models.WebinarPlan>) {
  const [defaultValues] = useState(() => formValues(record))
  const { data: batches } = useQuery(queries.webinarBatches.options())
  const batchOptions = useSelectOptions({ records: batches?.data, label: batchLabel, value: 'id' })

  const { save, isSaving } = useSaveRecord({
    schema: WebinarPlanFormSchema,
    options: queries.webinarPlans.save(record?.id),
    successMessage: 'The plan was saved',
    onSaved: () => onOpenChange(false),
  })

  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: WebinarPlanFormSchema, onChange: WebinarPlanFormSchema },
    onSubmit: ({ value }) => save(value),
  })

  // The number input also reports the values it is given, so only a real
  // change recalculates the selling price.
  const setPricing = (change: { base_price?: number; discount?: number }) => {
    const { base_price, discount } = form.state.values
    const next = { base_price, discount, ...change }
    if (next.base_price === base_price && next.discount === discount) return

    form.setFieldValue('base_price', next.base_price)
    form.setFieldValue('discount', next.discount)
    form.setFieldValue('selling_price', discountedPrice(next.base_price, next.discount))
  }

  return (
    <RecordFormDialog
      name="Webinar Plan"
      isEdit={Boolean(record)}
      loading={isSaving}
      onSubmit={form.handleSubmit}
      onOpenChange={onOpenChange}
    >
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <form.AppField
          name="title"
          children={(field) => (
            <field.TextField asterisk label="Title" placeholder="e.g. Webinar Title" />
          )}
        />

        <form.AppField
          name="webinar_batch_id"
          children={(field) => (
            <field.SelectField
              asterisk
              label="Webinar Batch"
              placeholder="Select webinar batch"
              options={batchOptions}
            />
          )}
        />
      </div>

      <form.AppField
        name="description"
        children={(field) => (
          <field.TextareaField
            asterisk
            label="Description"
            placeholder="e.g. Webinar Description"
          />
        )}
      />

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <form.AppField
          name="base_price"
          children={(field) => (
            <field.NumberField
              asterisk
              label="Base Price"
              decimalScale={0}
              allowNegative={false}
              placeholder="e.g. 100000"
              onValueChange={(value) => setPricing({ base_price: Number(value) })}
            />
          )}
        />

        <form.AppField
          name="discount"
          children={(field) => (
            <field.NumberField
              label="Discount %"
              decimalScale={0}
              allowNegative={false}
              placeholder="e.g. 10"
              suffix=" %"
              onValueChange={(value) => setPricing({ discount: Math.min(Number(value), 100) })}
            />
          )}
        />

        <form.AppField
          name="selling_price"
          children={(field) => (
            <field.NumberField
              disabled
              label="Selling Price"
              decimalScale={0}
              onValueChange={(value) => field.handleChange(Number(value))}
            />
          )}
        />
      </div>

      <form.Field name="features" mode="array">
        {(field) => (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">
                Features <span className="text-destructive">*</span>
              </span>
              <ButtonAdd
                label="Add Feature"
                variant="secondary"
                onClick={() => field.pushValue({ text: '' })}
              />
            </div>
            {field.state.value.map((_, index) => (
              <div key={index} className="flex items-end gap-2">
                <form.AppField
                  name={`features[${index}].text`}
                  children={(subField) => (
                    <div className="flex-1">
                      <subField.TextField
                        label={`Feature ${index + 1}`}
                        placeholder="e.g. Lifetime recording access"
                      />
                    </div>
                  )}
                />
                <ButtonRemove
                  withText={false}
                  className="size-10"
                  aria-label={`Remove feature ${index + 1}`}
                  onClick={() => field.removeValue(index)}
                />
              </div>
            ))}
            <FieldError errors={field.state.meta.errors} />
          </div>
        )}
      </form.Field>

      <form.AppField
        name="is_active"
        children={(field) => <field.CheckboxField label="Active: offered to visitors" />}
      />
    </RecordFormDialog>
  )
}
