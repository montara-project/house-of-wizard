import SimpleAlertScrollableDialogForm from '@house-of-wizard/shared/components/block/common/simple-alert-scrollable-dialog-form'

interface RecordFormDialogProps {
  /** What a record is called, capitalised: `Mini Course`. */
  name: string
  isEdit: boolean
  loading: boolean
  onSubmit: () => void
  onOpenChange: (open: boolean) => void
  children: React.ReactNode
}

/** Dialog around the form of one record; mount it only while it is open. */
export default function RecordFormDialog({
  name,
  isEdit,
  loading,
  onSubmit,
  onOpenChange,
  children,
}: RecordFormDialogProps) {
  return (
    <SimpleAlertScrollableDialogForm
      open
      onOpenChange={onOpenChange}
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit()
      }}
      title={`${isEdit ? 'Edit' : 'Create'} ${name}`}
      confirmText={isEdit ? 'Update' : 'Save'}
      loading={loading}
      size="xl"
    >
      {children}
    </SimpleAlertScrollableDialogForm>
  )
}
