import type { AdaService } from './contracts'
import { createDemoService } from './demo/demoService'

export type { AdaService, ConnectorCheck } from './contracts'

/**
 * Service selection. Only the demo implementation exists today; it serves
 * bundled, simulated data with no network calls. To connect a real backend,
 * implement AdaService (e.g. createHttpService) and select it here.
 */
export const ada: AdaService = createDemoService()
export const isDemo = ada.mode === 'demo'
