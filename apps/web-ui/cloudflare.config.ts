import { bindings, defineConfig, defineWorker } from 'cf/config'

export default defineConfig({
  worker: defineWorker({
    name: 'house-of-wizard-web',
    entrypoint: 'vinext/server/fetch-handler',
    compatibilityDate: '2026-10-22',
    compatibilityFlags: ['nodejs_compat'],
    assets: {
      htmlHandling: 'none',
      notFoundHandling: 'none',
      runWorkerFirst: ['/*', '!/_next/static/*', '!/*/_next/static/*'],
    },
    env: {
      ASSETS: bindings.assets(),
      IMAGES: bindings.images(),
    },
    observability: { enabled: true },
    // At cutover: takes the domain over from the previous site's Worker (how-main-web).
    // domains: ["house-of-wizard.xyz"],
  }),
})
