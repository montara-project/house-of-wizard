import { SITE_NAME } from '@house-of-wizard/shared/constants/meta'

/** Document head of a page. */
export function pageHead(title: string) {
  return { meta: [{ title: `${title} | ${SITE_NAME} Admin` }] }
}
