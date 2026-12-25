import { INSTRUCTOR_STATUSES } from '@house-of-wizard/shared/constants/instructor'
import { ROLE_ID } from '@house-of-wizard/shared/constants/role'
import { useAppForm } from '@house-of-wizard/shared/hooks/form'
import { useSelectOptions } from '@house-of-wizard/shared/hooks/use-select-options'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'

import type { Models } from '@/lib/api/models'

import { useSaveRecord } from '@/hooks/use-save-record'
import { InstructorFormSchema, type InstructorFormValues } from '@/lib/api/dtos/instructor'
import { queries } from '@/lib/api/queries'

import type { RecordFormProps } from '../../common/record-actions'

import RecordFormDialog from '../../common/record-form-dialog'

const STATUS_OPTIONS = INSTRUCTOR_STATUSES.map((status) => ({ value: status, label: status }))

function formValues(record?: Models.Instructor): InstructorFormValues {
  return {
    user_id: record?.user_id ?? '',
    status: record?.status ?? 'LECTURER',
    bio: record?.bio ?? '',
    image: record?.image ?? null,
    is_active: record?.is_active ?? true,
    is_verified: record?.is_verified ?? false,
    balance: record?.balance ?? 0,
    total_withdraw: record?.total_withdraw ?? 0,
    total_withdraw_fee: record?.total_withdraw_fee ?? 0,
  }
}

export default function InstructorForm({
  record,
  onOpenChange,
}: RecordFormProps<Models.Instructor>) {
  const [defaultValues] = useState(() => formValues(record))
  const { data: users } = useQuery(queries.users.options({ role_id: ROLE_ID.INSTRUCTOR }))
  const userOptions = useSelectOptions({
    records: users?.data,
    label: (user) => `${user.fullname} - ${user.email ?? 'no email'}`,
    value: 'id',
  })

  // An instructor stays the same person, who may have another role by now.
  const currentUser = record && {
    value: record.user_id,
    label: record.user?.fullname ?? record.user_id,
  }

  const { save, isSaving } = useSaveRecord({
    schema: InstructorFormSchema,
    options: queries.instructors.save(record?.id),
    successMessage: 'The instructor was saved',
    onSaved: () => onOpenChange(false),
  })

  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: InstructorFormSchema, onChange: InstructorFormSchema },
    onSubmit: ({ value }) => save(value),
  })

  return (
    <RecordFormDialog
      name="Instructor"
      isEdit={Boolean(record)}
      loading={isSaving}
      onSubmit={form.handleSubmit}
      onOpenChange={onOpenChange}
    >
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <form.AppField
          name="user_id"
          children={(field) => (
            <field.SelectField
              asterisk
              label="User"
              placeholder="Select user"
              disabled={Boolean(currentUser)}
              options={currentUser ? [currentUser] : userOptions}
            />
          )}
        />

        <form.AppField
          name="status"
          children={(field) => (
            <field.SelectField
              asterisk
              label="Status"
              placeholder="Select status"
              options={STATUS_OPTIONS}
            />
          )}
        />
      </div>

      <form.AppField
        name="bio"
        children={(field) => (
          <field.TextareaField
            asterisk
            label="Bio"
            placeholder="e.g. On-chain analyst since 2020"
            rows={4}
          />
        )}
      />

      <form.AppField
        name="is_active"
        children={(field) => <field.CheckboxField label="Active: can be assigned to batches" />}
      />

      <form.AppField
        name="is_verified"
        children={(field) => <field.CheckboxField label="Verified" />}
      />
    </RecordFormDialog>
  )
}
