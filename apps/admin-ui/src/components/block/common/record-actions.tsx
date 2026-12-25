import type { ApiDeleteResponse } from '@house-of-wizard/shared/types/api'

import RowColumnAction from '@house-of-wizard/shared/components/block/common/row-column-action'
import SimpleAlertDialog from '@house-of-wizard/shared/components/block/common/simple-alert-dialog'
import { toastAxiosError } from '@house-of-wizard/shared/lib/axios-error'
import { useMutation, type UseMutationOptions } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'

export interface RecordFormProps<T> {
  /** The record to edit; leave out to create one. */
  record?: T
  onOpenChange: (open: boolean) => void
}

interface RecordActionsProps<T> {
  record: T
  /** What a record is called, in lower case: `mini course`. */
  name: string
  deleteOptions: UseMutationOptions<ApiDeleteResponse, Error, string>
  form?: React.ComponentType<RecordFormProps<T>>
}

/** Edit and delete actions of a table row, with their dialogs. */
export default function RecordActions<T extends { id: string }>({
  record,
  name,
  deleteOptions,
  form: Form,
}: RecordActionsProps<T>) {
  const [openEdit, setOpenEdit] = useState(false)
  const [openDelete, setOpenDelete] = useState(false)
  const deletion = useMutation(deleteOptions)

  const handleDelete = async () => {
    try {
      await deletion.mutateAsync(record.id)
      toast.success(`The ${name} was deleted`)
    } catch (error) {
      toastAxiosError(error)
    }
  }

  return (
    <>
      <RowColumnAction
        onEdit={Form && (() => setOpenEdit(true))}
        onDelete={() => setOpenDelete(true)}
      />

      <SimpleAlertDialog
        title={`Do you want to delete this ${name}?`}
        description={`This ${name} will no longer be available.`}
        open={openDelete}
        onOpenChange={setOpenDelete}
        onConfirm={handleDelete}
        confirmText="Delete"
        variant="destructive"
      />

      {Form && openEdit && <Form record={record} onOpenChange={setOpenEdit} />}
    </>
  )
}
