import { CHAIN_ID } from '@house-of-wizard/shared/constants/chain'
import { useAppForm } from '@house-of-wizard/shared/hooks/form'
import { useSelectOptions } from '@house-of-wizard/shared/hooks/use-select-options'
import { useQuery } from '@tanstack/react-query'
import { addDays } from 'date-fns'
import { useState } from 'react'

import type { Models } from '@/lib/api/models'

import { useSaveRecord } from '@/hooks/use-save-record'
import { WebinarPrivateFormSchema, type WebinarPrivateFormValues } from '@/lib/api/dtos/webinar'
import { queries } from '@/lib/api/queries'
import { batchLabel } from '@/lib/labels'

import type { RecordFormProps } from '../../common/record-actions'

import RecordFormDialog from '../../common/record-form-dialog'

function formValues(record?: Models.WebinarPrivate): WebinarPrivateFormValues {
  return {
    webinar_batch_id: record?.webinar_batch_id ?? '',
    instructor_id: record?.instructor_id ?? '',
    category_id: record?.category_id ?? '',
    title: record?.title ?? '',
    description: record?.description ?? '',
    start_date: record ? new Date(record.start_date) : new Date(),
    end_date: record ? new Date(record.end_date) : addDays(new Date(), 1),
    webinar_url: record?.webinar_url ?? '',
    recording_url: record?.recording_url ?? '',
    recording_price: record?.recording_price ?? 0,
    recording_period: record?.recording_period ?? '',
    is_active: record?.is_active ?? true,
    is_practice: record?.is_practice ?? false,
    chain_id: record?.chain_id ?? CHAIN_ID.BASE,
  }
}

export default function WebinarCourseForm({
  record,
  onOpenChange,
}: RecordFormProps<Models.WebinarPrivate>) {
  const [defaultValues] = useState(() => formValues(record))

  const { data: batches } = useQuery(queries.webinarBatches.options())
  const { data: instructors } = useQuery(queries.instructors.options({ status: 'LECTURER' }))
  const { data: categories } = useQuery(queries.categories.options())

  const batchOptions = useSelectOptions({ records: batches?.data, label: batchLabel, value: 'id' })
  const instructorOptions = useSelectOptions({
    records: instructors?.data,
    label: (item) => item.user?.fullname ?? '-',
    value: 'id',
  })
  const categoryOptions = useSelectOptions({
    records: categories?.data,
    label: 'name',
    value: 'id',
  })

  const { save, isSaving } = useSaveRecord({
    schema: WebinarPrivateFormSchema,
    options: queries.webinarPrivates.save(record?.id),
    successMessage: 'The course was saved',
    onSaved: () => onOpenChange(false),
  })

  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: WebinarPrivateFormSchema, onChange: WebinarPrivateFormSchema },
    onSubmit: ({ value }) => save(value),
  })

  return (
    <RecordFormDialog
      name="Webinar Course"
      isEdit={Boolean(record)}
      loading={isSaving}
      onSubmit={form.handleSubmit}
      onOpenChange={onOpenChange}
    >
      <form.AppField
        name="title"
        children={(field) => (
          <field.TextField asterisk label="Title" placeholder="e.g. Webinar Title" />
        )}
      />

      <form.AppField
        name="description"
        children={(field) => (
          <field.TextareaField label="Description" placeholder="e.g. Webinar Description" />
        )}
      />

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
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

        <form.AppField
          name="instructor_id"
          children={(field) => (
            <field.SelectField
              asterisk
              label="Instructor"
              placeholder="Select instructor"
              options={instructorOptions}
            />
          )}
        />

        <form.AppField
          name="category_id"
          children={(field) => (
            <field.SelectField
              asterisk
              label="Category"
              placeholder="Select category"
              options={categoryOptions}
            />
          )}
        />

        <form.AppField
          name="chain_id"
          children={(field) => (
            <field.TextField asterisk label="Chain ID" placeholder="e.g. 8453" />
          )}
        />

        <form.AppField
          name="start_date"
          children={(field) => (
            <field.DatePickerField
              asterisk
              label="Start Date"
              minDate={record ? undefined : new Date()}
              onDateChange={(date) => {
                if (date) form.setFieldValue('end_date', addDays(date, 1))
              }}
            />
          )}
        />

        <form.Subscribe
          selector={(state) => state.values.start_date}
          children={(startDate) => (
            <form.AppField
              name="end_date"
              children={(field) => (
                <field.DatePickerField asterisk label="End Date" minDate={startDate} />
              )}
            />
          )}
        />

        <form.AppField
          name="webinar_url"
          children={(field) => (
            <field.TextField label="Webinar URL" placeholder="e.g. https://example.com" />
          )}
        />

        <form.AppField
          name="recording_url"
          children={(field) => (
            <field.TextField label="Recording URL" placeholder="e.g. https://example.com" />
          )}
        />

        <form.AppField
          name="recording_price"
          children={(field) => (
            <field.NumberField
              asterisk
              label="Recording Price"
              decimalScale={0}
              allowNegative={false}
              placeholder="e.g. 100000"
              onValueChange={(value) => field.handleChange(Number(value))}
            />
          )}
        />

        <form.AppField
          name="recording_period"
          children={(field) => (
            <field.TextField label="Recording Period" placeholder="e.g. 30 days" />
          )}
        />
      </div>

      <form.AppField
        name="is_practice"
        children={(field) => <field.CheckboxField label="Practice session" />}
      />

      <form.AppField
        name="is_active"
        children={(field) => <field.CheckboxField label="Active: visible to members" />}
      />
    </RecordFormDialog>
  )
}
