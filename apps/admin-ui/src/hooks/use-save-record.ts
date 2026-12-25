import type { z } from 'zod'

import { parseDto } from '@house-of-wizard/shared/dtos/parse'
import { toastAxiosError } from '@house-of-wizard/shared/lib/axios-error'
import { useMutation, type UseMutationOptions } from '@tanstack/react-query'
import { toast } from 'sonner'

interface SaveRecordOptions<TSchema extends z.ZodType> {
  schema: TSchema
  options: UseMutationOptions<any, Error, z.output<TSchema>>
  /** Toast shown once the record is saved. */
  successMessage: string
  onSaved: () => void
}

/** Submit handler of a record form: validate, save, then report the outcome. */
export function useSaveRecord<TSchema extends z.ZodType>({
  schema,
  options,
  successMessage,
  onSaved,
}: SaveRecordOptions<TSchema>) {
  const mutation = useMutation(options)

  const save = async (values: z.input<TSchema>) => {
    try {
      await mutation.mutateAsync(parseDto(schema, values))
      toast.success(successMessage)
      onSaved()
    } catch (error) {
      toastAxiosError(error)
    }
  }

  return { save, isSaving: mutation.isPending }
}
