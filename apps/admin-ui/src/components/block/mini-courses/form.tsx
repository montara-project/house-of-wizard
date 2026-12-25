import { CHAIN_ID } from '@house-of-wizard/shared/constants/chain'
import { useAppForm } from '@house-of-wizard/shared/hooks/form'
import { useSelectOptions } from '@house-of-wizard/shared/hooks/use-select-options'
import { useQuery } from '@tanstack/react-query'
import { addDays } from 'date-fns'
import { useState } from 'react'

import type { Models } from '@/lib/api/models'

import { useSaveRecord } from '@/hooks/use-save-record'
import { WebinarFormSchema, type WebinarFormValues } from '@/lib/api/dtos/webinar'
import { queries } from '@/lib/api/queries'

import type { RecordFormProps } from '../common/record-actions'

import RecordFormDialog from '../common/record-form-dialog'

function formValues(record?: Models.Webinar): WebinarFormValues {
  return {
    title: record?.title ?? '',
    description: record?.description ?? '',
    speakers: record?.speakers ?? '',
    category_id: record?.category_id ?? '',
    start_date: record ? new Date(record.start_date) : new Date(),
    end_date: record ? new Date(record.end_date) : addDays(new Date(), 1),
    webinar_url: record?.webinar_url ?? '',
    recording_url: record?.recording_url ?? '',
    ipfs_cid: record?.ipfs_cid ?? '',
    is_active: record?.is_active ?? true,
    is_premium: record?.is_premium ?? false,
    chain_id: record?.chain_id ?? CHAIN_ID.BASE,
  }
}

export default function MiniCourseForm({ record, onOpenChange }: RecordFormProps<Models.Webinar>) {
  const [defaultValues] = useState(() => formValues(record))
  const { data: categories } = useQuery(queries.categories.options())
  const categoryOptions = useSelectOptions({
    records: categories?.data,
    label: 'name',
    value: 'id',
  })

  const { save, isSaving } = useSaveRecord({
    schema: WebinarFormSchema,
    options: queries.webinars.save(record?.id),
    successMessage: 'The mini course was saved',
    onSaved: () => onOpenChange(false),
  })

  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: WebinarFormSchema, onChange: WebinarFormSchema },
    onSubmit: ({ value }) => save(value),
  })

  return (
    <RecordFormDialog
      name="Mini Course"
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
          name="speakers"
          children={(field) => (
            <field.TextField asterisk label="Speakers" placeholder="e.g. Speaker 1, Speaker 2" />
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
          name="start_date"
          children={(field) => (
            <field.DatePickerField
              asterisk
              label="Start Date"
              minDate={record ? undefined : new Date()}
              onDateChange={(date) => {
                if (date) form.setFieldValue('end_date', addDays(date, 14))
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
          name="ipfs_cid"
          children={(field) => <field.TextField label="IPFS CID" placeholder="e.g. QmHash" />}
        />

        <form.AppField
          name="chain_id"
          children={(field) => (
            <field.TextField asterisk label="Chain ID" placeholder="e.g. 8453" />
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
      </div>

      <form.AppField
        name="is_premium"
        children={(field) => (
          <field.CheckboxField label="Premium: leave unchecked for a free mini course" />
        )}
      />

      <form.AppField
        name="is_active"
        children={(field) => <field.CheckboxField label="Active: visible to visitors" />}
      />
    </RecordFormDialog>
  )
}
