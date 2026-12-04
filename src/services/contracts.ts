import type {
  Alert,
  ArchitectureVersion,
  Artifact,
  AuditEvent,
  Binding,
  CompilerStage,
  Connector,
  Dbir,
  Engine,
  EngineHealth,
  ExtractionResult,
  LoopStage,
  MetricPoint,
  OptimizationHistoryItem,
  OverviewStats,
  PlacementDecision,
  Policy,
  Principal,
  Recommendation,
  ResolutionResult,
  TraceSpan,
} from '@/types/domain'

export interface ConnectorCheck {
  connectorId: string
  simulated: boolean
  ok: boolean
  message: string
  at: string
}

/**
 * The single seam between the UI and any backend. The demo implementation
 * (src/services/demo) satisfies this with bundled, simulated data. A real
 * API client must implement the same interface; no page imports demo data
 * directly.
 */
export interface AdaService {
  readonly mode: 'demo' | 'api'

  getOverview(): Promise<OverviewStats>
  getDbir(): Promise<Dbir>
  getEngines(): Promise<Engine[]>
  getPlacements(): Promise<PlacementDecision[]>
  extractRequirements(text: string): Promise<ExtractionResult>
  getScenarioRequirements(): Promise<string>

  getCompilerRun(): Promise<CompilerStage[]>
  getArtifacts(): Promise<Artifact[]>

  getBindings(): Promise<Binding[]>
  getPrincipals(): Promise<Principal[]>
  resolveBinding(request: { logical: string; principalId: string; operatorId?: string }): Promise<ResolutionResult>
  getAuditEvents(): Promise<AuditEvent[]>

  getRecommendations(): Promise<Recommendation[]>
  setRecommendationStage(id: string, stage: LoopStage): Promise<Recommendation>
  getMetrics(): Promise<MetricPoint[]>
  getOptimizationHistory(): Promise<OptimizationHistoryItem[]>

  getConnectors(): Promise<Connector[]>
  checkConnector(id: string): Promise<ConnectorCheck>
  getPolicies(): Promise<Policy[]>
  getEngineHealth(): Promise<EngineHealth[]>
  getAlerts(): Promise<Alert[]>
  getTrace(): Promise<TraceSpan[]>
  getArchitectureHistory(): Promise<ArchitectureVersion[]>
}
