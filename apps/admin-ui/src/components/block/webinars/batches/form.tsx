import { WEBINAR_BATCH_TYPES } from '@house-of-wizard/shared/constants/webinar'
import { useAppForm } from '@house-of-wizard/shared/hooks/form'
import { useSelectOptions } from '@house-of-wizard/shared/hooks/use-select-options'
import { useQuery } from '@tanstack/react-query'
import { addDays, differenceInDays } from 'date-fns'
import { useState } from 'react'

import type { Models } from '@/lib/api/models'

import { useSaveRecord } from '@/hooks/use-save-record'
import {
  NO_ASSISTANT,
  WebinarBatchFormSchema,
  type WebinarBatchFormValues,
} from '@/lib/api/dtos/webinar'
import { queries } from '@/lib/api/queries'

import type { RecordFormProps } from '../../common/record-actions'

import RecordFormDialog from '../../common/record-form-dialog'

const DEFAULT_DAYS = 14

const TYPE_OPTIONS = WEBINAR_BATCH_TYPES.map((type) => ({ value: type, label: type }))

const durationBetween = (start: Date, end: Date) => `${differenceInDays(end, start)} days`

function formValues(record?: Models.WebinarBatch): WebinarBatchFormValues {
  return {
    instructor_id: record?.instructor_id ?? '',
    assistant_id: record?.assistant_id ?? NO_ASSISTANT,
    name: record?.name ?? '',
    batch: record?.batch ?? 1,
    type: record?.type ?? 'EXPRESS',
    start_date: record ? new Date(record.start_date) : new Date(),
    end_date: record ? new Date(record.end_date) : addDays(new Date(), DEFAULT_DAYS),
    duration: record?.duration ?? `${DEFAULT_DAYS} days`,
    is_active: record?.is_active ?? true,
  }
}

const instructorName = (item: Models.Instructor) => item.user?.fullname ?? '-'

export default function WebinarBatchForm({
  record,
  onOpenChange,
}: RecordFormProps<Models.WebinarBatch>) {
  const [defaultValues] = useState(() => formValues(record))

  const { data: lecturers } = useQuery(queries.instructors.options({ status: 'LECTURER' }))
  const { data: assistants } = useQuery(queries.instructors.options({ status: 'ASSISTANT' }))

  const lecturerOptions = useSelectOptions({
    records: lecturers?.data,
    label: instructorName,
    value: 'id',
  })
  const assistantOptions = useSelectOptions({
    records: assistants?.data,
    label: instructorName,
    value: 'id',
  })

  const { save, isSaving } = useSaveRecord({
    schema: WebinarBatchFormSchema,
    options: queries.webinarBatches.save(record?.id),
    successMessage: 'The batch was saved',
    onSaved: () => onOpenChange(false),
  })

  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: WebinarBatchFormSchema, onChange: WebinarBatchFormSchema },
    onSubmit: ({ value }) => save(value),
  })

  return (
    <RecordFormDialog
      name="Webinar Batch"
      isEdit={Boolean(record)}
      loading={isSaving}
      onSubmit={form.handleSubmit}
      onOpenChange={onOpenChange}
    >
      <form.AppField
        name="name"
        children={(field) => (
          <field.TextField asterisk label="Name" placeholder="e.g. Web3 Data Analyst" />
        )}
      />

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <form.AppField
          name="type"
          children={(field) => (
            <field.SelectField
              asterisk
              label="Type"
              placeholder="Select type"
              options={TYPE_OPTIONS}
            />
          )}
        />

        <form.AppField
          name="batch"
          children={(field) => (
            <field.NumberField
              asterisk
              label="Batch Number"
              decimalScale={0}
              allowNegative={false}
              placeholder="e.g. 1"
              onValueChange={(value) => field.handleChange(Number(value))}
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
              options={lecturerOptions}
            />
          )}
        />

        <form.AppField
          name="assistant_id"
          children={(field) => (
            <field.SelectField
              label="Assistant"
              options={[{ value: NO_ASSISTANT, label: 'No assistant' }, ...assistantOptions]}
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
                if (!date) return
                form.setFieldValue('end_date', addDays(date, DEFAULT_DAYS))
                form.setFieldValue('duration', `${DEFAULT_DAYS} days`)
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
                <field.DatePickerField
                  asterisk
                  label="End Date"
                  minDate={startDate}
                  onDateChange={(date) => {
                    if (date && startDate) {
                      form.setFieldValue('duration', durationBetween(startDate, date))
                    }
                  }}
                />
              )}
            />
          )}
        />
      </div>

      <form.AppField
        name="duration"
        children={(field) => (
          <field.TextField asterisk label="Duration" placeholder="e.g. 14 days" />
        )}
      />

      <form.AppField
        name="is_active"
        children={(field) => <field.CheckboxField label="Active: open for registration" />}
      />
    </RecordFormDialog>
  )
}
