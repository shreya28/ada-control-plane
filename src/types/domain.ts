/**
 * ADA domain types. These are the contracts between the UI and the service
 * layer (src/services). A real backend must return the same shapes.
 */

export type DataModel =
  | 'relational'
  | 'distributed-sql'
  | 'document'
  | 'wide-column'
  | 'key-value'
  | 'graph'
  | 'search'
  | 'vector'
  | 'olap'
  | 'time-series'
  | 'lakehouse'

export type ConsistencyLevel = 'strong' | 'tunable' | 'eventual'

export type Classification = 'public' | 'internal' | 'confidential' | 'personal'

export type Domain = 'Fleet' | 'Inspection' | 'Compliance' | 'Telemetry' | 'Analytics' | 'Identity'

export type Criterion =
  | 'modelFit'
  | 'consistency'
  | 'writeThroughput'
  | 'readLatency'
  | 'analytics'
  | 'horizontalScale'
  | 'operationalMaturity'
  | 'costEfficiency'

export interface Engine {
  id: string
  name: string
  model: DataModel
  consistency: ConsistencyLevel
  transactions: boolean
  /** Can store fields classified as personal data under governance policy GOV-03. */
  personalDataApproved: boolean
  /** Supports append-only / tamper-evident storage for audit records. */
  appendOnlyAudit: boolean
  /** Deployable self-managed or on more than one cloud (scenario NFR-07, vendor neutrality). */
  portable: boolean
  /** 0–10 relative capability ratings used by the demo scoring model. Not benchmarks. */
  ratings: Record<Exclude<Criterion, 'modelFit'>, number>
  summary: string
}

export interface Attribute {
  name: string
  type: string
  nullable?: boolean
  pk?: boolean
  fk?: string
  classification: Classification
  note?: string
}

export interface Relationship {
  id: string
  from: string
  to: string
  cardinality: '1:1' | '1:N' | 'N:1' | 'N:M'
  label: string
  enforced: 'foreign-key' | 'application' | 'event'
}

export interface Workload {
  /** Estimated row/document volume for the demo scenario. */
  volume: string
  readsPerSec: string
  writesPerSec: string
  pattern: string
  latencyTarget: string
}

export interface EntityIndex {
  name: string
  columns: string[]
  kind: 'btree' | 'hash' | 'gin' | 'brin' | 'secondary' | 'inverted' | 'hnsw' | 'sort-key'
}

export interface EntityVersion {
  version: string
  date: string
  change: string
}

export interface DbirEntity {
  id: string
  name: string
  domain: Domain
  description: string
  owner: string
  attributes: Attribute[]
  workload: Workload
  consistency: ConsistencyLevel
  requiresTransactions: boolean
  appendOnly: boolean
  classification: Classification
  residency: string
  retention: string
  preferredModels: Partial<Record<DataModel, number>>
  weights: Partial<Record<Criterion, number>>
  indexes: EntityIndex[]
  partitioning?: string
  versions: EntityVersion[]
  lineage: string[]
  keywords: string[]
}

export interface Dbir {
  id: string
  name: string
  version: string
  generatedAt: string
  entities: DbirEntity[]
  relationships: Relationship[]
}

export interface ConstraintResult {
  id: string
  rule: string
  passed: boolean
  detail: string
}

export interface EngineScore {
  engineId: string
  total: number
  breakdown: Record<Criterion, number>
  eligible: boolean
  constraints: ConstraintResult[]
}

export interface PlacementDecision {
  entityId: string
  engineId: string
  scores: EngineScore[]
  rationale: string[]
  /** Engine with the best weighted score that was excluded by a hard constraint, if any. */
  overriddenBy?: { engineId: string; reason: string }
}

export type StageStatus = 'passed' | 'warning' | 'failed' | 'pending' | 'running' | 'blocked'

export interface CompilerStage {
  id: string
  name: string
  status: StageStatus
  durationMs: number
  input: string
  output: string
  warnings: string[]
  errors: string[]
}

export type ArtifactKind = 'ddl' | 'nosql' | 'migration' | 'api' | 'event' | 'test' | 'infra' | 'metadata'

export interface Artifact {
  id: string
  kind: ArtifactKind
  path: string
  language: string
  target: string
  content: string
}

export type BindingStatus = 'approved' | 'pending' | 'revoked'

export interface BindingVersion {
  version: number
  physical: string
  status: BindingStatus
  approvedBy: string
  at: string
  note: string
}

export interface Binding {
  logical: string
  entityId: string
  engineId: string
  physical: string
  status: BindingStatus
  version: number
  allowedRoles: string[]
  scope: 'operator' | 'platform'
  history: BindingVersion[]
}

export interface Principal {
  id: string
  label: string
  role: string
  operatorId?: string
}

export interface ResolutionStep {
  check: string
  passed: boolean
  detail: string
}

export interface ResolutionResult {
  logical: string
  principalId: string
  outcome: 'resolved' | 'denied'
  physical?: string
  reason: string
  steps: ResolutionStep[]
  at: string
}

export interface AuditEvent {
  id: string
  at: string
  actor: string
  action: string
  target: string
  outcome: 'allow' | 'deny' | 'info'
  detail: string
}

export type LoopStage =
  | 'Observe'
  | 'Diagnose'
  | 'Recommend'
  | 'Simulate'
  | 'Benchmark'
  | 'Approve'
  | 'Deploy'
  | 'Verify'
  | 'Rollback'

export interface Recommendation {
  id: string
  title: string
  target: string
  engineId: string
  category: 'index' | 'partition' | 'cache' | 'query' | 'placement' | 'retention'
  risk: 'low' | 'medium' | 'high'
  confidence: number
  evidence: string[]
  expectedImpact: string
  change: string
  rollback: string
  stage: LoopStage
  before: { p95Ms: number; cpuPct: number; readsPerQuery: number }
  after: { p95Ms: number; cpuPct: number; readsPerQuery: number }
}

export interface MetricPoint {
  t: string
  p95Ms: number
  throughput: number
  cpuPct: number
  storageGb: number
}

export interface OptimizationHistoryItem {
  id: string
  at: string
  title: string
  outcome: 'verified' | 'rolled-back' | 'rejected'
  note: string
}

export interface Connector {
  id: string
  engineId: string
  name: string
  environment: 'dev' | 'staging' | 'prod'
  status: 'simulated' | 'not-configured' | 'unverified'
  host: string
  secretRef: string
  capabilities: string[]
  lastCheck?: string
}

export interface Policy {
  id: string
  name: string
  category: 'Classification' | 'Residency' | 'Retention' | 'Access' | 'Audit' | 'Change control'
  description: string
  enforcement: 'hard' | 'advisory'
  appliesTo: string[]
  status: 'passing' | 'warning' | 'violation'
  finding: string
}

export interface EngineHealth {
  engineId: string
  status: 'healthy' | 'degraded' | 'unknown'
  p95Ms: number
  connections: number
  storageGb: number
  replicationLagMs: number
}

export interface Alert {
  id: string
  at: string
  severity: 'info' | 'warning' | 'critical'
  source: string
  message: string
}

export interface TraceSpan {
  id: string
  name: string
  service: string
  startMs: number
  durationMs: number
  status: 'ok' | 'error'
}

export interface ArchitectureVersion {
  id: string
  version: string
  at: string
  author: string
  summary: string
  status: 'current' | 'superseded' | 'draft'
  changes: { kind: 'added' | 'changed' | 'removed'; text: string }[]
  placements: Record<string, string>
}

export interface ExtractionResult {
  entities: { id: string; name: string; domain: Domain; matched: string[] }[]
  relationships: Relationship[]
  workload: { label: string; value: string; source: string }[]
  functional: string[]
  nonFunctional: string[]
  consistency: { scope: string; level: ConsistencyLevel; reason: string }[]
  security: string[]
  retention: string[]
  suggestions: { entityId: string; engineId: string; reason: string }[]
  openQuestions: string[]
}

export interface OverviewStats {
  entities: number
  relationships: number
  engines: number
  enginesInUse: number
  artifacts: number
  bindings: number
  openRecommendations: number
  policyFindings: number
}
