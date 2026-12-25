/** How an admin may sign in, as the API is configured. */
export interface SignInMethods {
  password: boolean
  oidc: boolean
  /** Name of the OIDC provider, for the button. */
  oidc_name: string
}
