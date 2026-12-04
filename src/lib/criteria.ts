import type { Criterion } from '@/types/domain'

export const CRITERIA: { id: Criterion; label: string }[] = [
  { id: 'modelFit', label: 'Data-model fit' },
  { id: 'consistency', label: 'Consistency' },
  { id: 'writeThroughput', label: 'Write throughput' },
  { id: 'readLatency', label: 'Read latency' },
  { id: 'analytics', label: 'Analytics' },
  { id: 'horizontalScale', label: 'Horizontal scale' },
  { id: 'operationalMaturity', label: 'Operational maturity' },
  { id: 'costEfficiency', label: 'Cost efficiency' },
]
