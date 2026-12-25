import type { Models } from './api/models'

/** How a batch is named in tables and selects. */
export function batchLabel(batch: Models.WebinarBatch | undefined): string {
  return batch ? `Batch ${batch.batch} - ${batch.name}` : '-'
}
