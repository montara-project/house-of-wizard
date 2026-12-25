export const WEBINAR_BATCH_TYPES = ['PRIVATE', 'EXPRESS', 'EXCLUSIVE', 'REGULAR'] as const

export type WebinarBatchType = (typeof WEBINAR_BATCH_TYPES)[number]
