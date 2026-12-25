import { authServices } from './auth'
import { transactionServices } from './transaction'
import { webinarServices } from './webinar'

export const services = {
  auth: authServices,
  transactions: transactionServices,
  webinars: webinarServices,
} as const
