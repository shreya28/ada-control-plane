import type {
  Alert,
  ArchitectureVersion,
  AuditEvent,
  Binding,
  CompilerStage,
  Connector,
  EngineHealth,
  MetricPoint,
  OptimizationHistoryItem,
  Policy,
  Principal,
  Recommendation,
  TraceSpan,
} from '@/types/domain'

/* All values below are simulated demo data for the sample scenario. */

export const COMPILER_STAGES: CompilerStage[] = [
  {
    id: 'requirements',
    name: 'Requirements',
    status: 'passed',
    durationMs: 420,
    input: 'Natural-language brief (1 document, 9 paragraphs)',
    output: '7 functional requirements, 7 non-functional requirements, 3 open questions',
    warnings: [],
    errors: [],
  },
  {
    id: 'domain',
    name: 'Domain Intelligence',
    status: 'passed',
    durationMs: 1180,
    input: 'Requirement set R1–R7, NFR-01–NFR-07',
    output: '15 entities across 6 domains, 17 relationships, data classifications',
    warnings: [],
    errors: [],
  },
  {
    id: 'dbir',
    name: 'DBIR',
    status: 'passed',
    durationMs: 360,
    input: 'Domain model',
    output: 'dbir-vims@v4 (15 entities, 74 attributes, 17 relationships)',
    warnings: [],
    errors: [],
  },
  {
    id: 'placement',
    name: 'Placement',
    status: 'warning',
    durationMs: 640,
    input: 'DBIR v4 + 15-engine catalogue + 5 hard constraints',
    output: '15 placements across 9 of 15 engines',
    warnings: ['Inspection and DefectFinding: top weighted engine (Spanner) excluded by NFR-07 vendor neutrality; CockroachDB selected.'],
    errors: [],
  },
  {
    id: 'architecture',
    name: 'Architecture',
    status: 'warning',
    durationMs: 520,
    input: 'Placement plan',
    output: '9 data stores, 6 CDC/event flows, 1 transactional outbox',
    warnings: ['Certificate (PostgreSQL) depends on Inspection (CockroachDB) in one business transaction: generated a transactional outbox + idempotent issuer instead of a distributed transaction.'],
    errors: [],
  },
  {
    id: 'validation',
    name: 'Validation',
    status: 'passed',
    durationMs: 910,
    input: 'Architecture + governance policies GOV-01…GOV-06',
    output: '42 checks: 41 passed, 1 advisory',
    warnings: [],
    errors: [],
  },
  {
    id: 'artifacts',
    name: 'Artifact Generation',
    status: 'passed',
    durationMs: 1430,
    input: 'Validated architecture',
    output: '16 artifacts: DDL, NoSQL schemas, migrations, API and event contracts, tests, infrastructure, metadata',
    warnings: [],
    errors: [],
  },
  {
    id: 'deployment',
    name: 'Deployment',
    status: 'blocked',
    durationMs: 0,
    input: 'Artifacts + target connectors',
    output: 'Dry-run plan only. Nothing was deployed.',
    warnings: [],
    errors: ['Connector "analytics-clickhouse" is not verified. Deployment plan blocked (fail closed).', 'Approval from change board required before any apply step.'],
  },
]

export const PRINCIPALS: Principal[] = [
  { id: 'svc-dispatch-a', label: 'Dispatch service · Operator A (sample)', role: 'operator-app', operatorId: 'op-7f3a' },
  { id: 'svc-dispatch-b', label: 'Dispatch service · Operator B (sample)', role: 'operator-app', operatorId: 'op-21c9' },
  { id: 'svc-regulator', label: 'Regulator analytics service', role: 'regulator-analytics' },
  { id: 'svc-certifier', label: 'Certificate issuer', role: 'certificate-issuer' },
  { id: 'usr-anon-inspector', label: 'Inspector INSP-0412 (sample)', role: 'inspector' },
]

export const BINDINGS: Binding[] = [
  {
    logical: 'inspection.records',
    entityId: 'inspection',
    engineId: 'cockroachdb',
    physical: 'crdb://vims-inspection/inspection',
    status: 'approved',
    version: 3,
    allowedRoles: ['operator-app', 'inspector', 'certificate-issuer'],
    scope: 'operator',
    history: [
      { version: 1, physical: 'postgresql://vims-core/inspection', status: 'revoked', approvedBy: 'change-board', at: '2026-09-04', note: 'Initial placement' },
      { version: 2, physical: 'crdb://vims-inspection/inspection', status: 'revoked', approvedBy: 'change-board', at: '2026-10-15', note: 'Moved to distributed SQL for HA' },
      { version: 3, physical: 'crdb://vims-inspection/inspection', status: 'approved', approvedBy: 'change-board', at: '2026-11-28', note: 'Monthly partitions + operator/time index' },
    ],
  },
  {
    logical: 'vehicle.status',
    entityId: 'vehicle_status',
    engineId: 'redis',
    physical: 'redis://vims-status/vs:*',
    status: 'approved',
    version: 2,
    allowedRoles: ['operator-app'],
    scope: 'operator',
    history: [
      { version: 1, physical: 'postgresql://vims-core/vehicle_status', status: 'revoked', approvedBy: 'change-board', at: '2026-09-04', note: 'Initial placement' },
      { version: 2, physical: 'redis://vims-status/vs:*', status: 'approved', approvedBy: 'change-board', at: '2026-10-15', note: 'Latency target sub-50 ms' },
    ],
  },
  {
    logical: 'certificate.registry',
    entityId: 'certificate',
    engineId: 'postgresql',
    physical: 'postgresql://vims-core/certificate',
    status: 'approved',
    version: 1,
    allowedRoles: ['operator-app', 'certificate-issuer'],
    scope: 'operator',
    history: [{ version: 1, physical: 'postgresql://vims-core/certificate', status: 'approved', approvedBy: 'change-board', at: '2026-09-04', note: 'Initial placement' }],
  },
  {
    logical: 'analytics.inspection_fact',
    entityId: 'inspection_fact',
    engineId: 'clickhouse',
    physical: 'clickhouse://vims-analytics/inspection_fact',
    status: 'pending',
    version: 1,
    allowedRoles: ['regulator-analytics'],
    scope: 'platform',
    history: [{ version: 1, physical: 'clickhouse://vims-analytics/inspection_fact', status: 'pending', approvedBy: '—', at: '2026-11-28', note: 'Awaiting connector verification and approval' }],
  },
  {
    logical: 'defects.search',
    entityId: 'defect_search',
    engineId: 'opensearch',
    physical: 'opensearch://vims-search/defect_search',
    status: 'approved',
    version: 2,
    allowedRoles: ['inspector'],
    scope: 'operator',
    history: [
      { version: 1, physical: 'opensearch://vims-search/defect_notes', status: 'revoked', approvedBy: 'change-board', at: '2026-10-15', note: 'Revoked: indexed unredacted notes (GOV-03)' },
      { version: 2, physical: 'opensearch://vims-search/defect_search', status: 'approved', approvedBy: 'change-board', at: '2026-11-03', note: 'Redacted index' },
    ],
  },
  {
    logical: 'audit.events',
    entityId: 'audit_event',
    engineId: 'postgresql',
    physical: 'postgresql://vims-core/audit_event',
    status: 'approved',
    version: 1,
    allowedRoles: ['regulator-analytics'],
    scope: 'platform',
    history: [{ version: 1, physical: 'postgresql://vims-core/audit_event', status: 'approved', approvedBy: 'change-board', at: '2026-09-04', note: 'Initial placement' }],
  },
  {
    logical: 'defects.notes_v1',
    entityId: 'defect_search',
    engineId: 'opensearch',
    physical: 'opensearch://vims-search/defect_notes',
    status: 'revoked',
    version: 1,
    allowedRoles: ['inspector'],
    scope: 'operator',
    history: [{ version: 1, physical: 'opensearch://vims-search/defect_notes', status: 'revoked', approvedBy: 'change-board', at: '2026-11-03', note: 'Revoked after GOV-03 finding' }],
  },
]

export const INITIAL_AUDIT: AuditEvent[] = [
  { id: 'a-1006', at: '2026-12-04T09:41:12+05:30', actor: 'svc-dispatch-a', action: 'resolve', target: 'vehicle.status', outcome: 'allow', detail: 'Resolved to redis://vims-status (v2), operator scope op-7f3a' },
  { id: 'a-1005', at: '2026-12-04T09:40:55+05:30', actor: 'svc-regulator', action: 'resolve', target: 'analytics.inspection_fact', outcome: 'deny', detail: 'Binding pending approval — fail closed' },
  { id: 'a-1004', at: '2026-12-04T09:38:02+05:30', actor: 'svc-dispatch-b', action: 'resolve', target: 'audit.events', outcome: 'deny', detail: 'Role operator-app not authorised' },
  { id: 'a-1003', at: '2026-11-28T10:46:40+05:30', actor: 'change-board', action: 'approve', target: 'inspection.records@v3', outcome: 'info', detail: 'Approved after validation report VR-118' },
  { id: 'a-1002', at: '2026-11-03T15:12:09+05:30', actor: 'change-board', action: 'revoke', target: 'defects.notes_v1', outcome: 'info', detail: 'Revoked: unredacted notes indexed (GOV-03)' },
]

export const RECOMMENDATIONS: Recommendation[] = [
  {
    id: 'rec-101',
    title: 'Covering index for operator inspection history',
    target: 'inspection',
    engineId: 'cockroachdb',
    category: 'index',
    risk: 'low',
    confidence: 0.86,
    evidence: [
      'Query fingerprint Q-7c1e (list inspections by operator, last 90 days) is 38% of read time (simulated trace sample).',
      'Plan shows index join back to primary for result and center_id columns.',
      'No write-heavy columns in proposed STORING list.',
    ],
    expectedImpact: 'Simulated estimate: p95 for Q-7c1e from ~48 ms to ~19 ms',
    change: 'CREATE INDEX inspection_operator_time_cov ON inspection (operator_id, inspected_at DESC) STORING (result, center_id, vehicle_id);',
    rollback: 'DROP INDEX inspection@inspection_operator_time_cov;',
    stage: 'Recommend',
    before: { p95Ms: 48, cpuPct: 61, readsPerQuery: 412 },
    after: { p95Ms: 19, cpuPct: 47, readsPerQuery: 96 },
  },
  {
    id: 'rec-102',
    title: 'Pre-aggregate monthly regulator dashboard',
    target: 'inspection_fact',
    engineId: 'clickhouse',
    category: 'query',
    risk: 'low',
    confidence: 0.78,
    evidence: [
      'Dashboard D-3 runs the same GROUP BY (operator_id, month, category) on every load.',
      'Scanned rows per query ≈ full table in the simulated workload.',
    ],
    expectedImpact: 'Simulated estimate: dashboard query from ~1.8 s to ~0.2 s',
    change: 'CREATE MATERIALIZED VIEW inspection_monthly_mv ENGINE = SummingMergeTree ORDER BY (operator_id, month, category) AS SELECT …',
    rollback: 'DROP VIEW inspection_monthly_mv;',
    stage: 'Simulate',
    before: { p95Ms: 1800, cpuPct: 72, readsPerQuery: 10_000 },
    after: { p95Ms: 210, cpuPct: 31, readsPerQuery: 140 },
  },
  {
    id: 'rec-103',
    title: 'Shorten StatusEvent compaction window',
    target: 'status_event',
    engineId: 'scylladb',
    category: 'partition',
    risk: 'medium',
    confidence: 0.64,
    evidence: [
      'Simulated read amplification rising on vehicle history scans older than 30 days.',
      'Window of 7 days produces large SSTables for high-churn vehicles.',
    ],
    expectedImpact: 'Simulated estimate: history-scan p95 from ~34 ms to ~22 ms; more compaction I/O',
    change: "ALTER TABLE vims.status_event WITH compaction = {'class':'TimeWindowCompactionStrategy','compaction_window_unit':'DAYS','compaction_window_size':1};",
    rollback: "ALTER TABLE vims.status_event WITH compaction = {… 'compaction_window_size':7};",
    stage: 'Diagnose',
    before: { p95Ms: 34, cpuPct: 44, readsPerQuery: 9 },
    after: { p95Ms: 22, cpuPct: 49, readsPerQuery: 4 },
  },
  {
    id: 'rec-104',
    title: 'Move certificate validity checks to status cache',
    target: 'certificate',
    engineId: 'redis',
    category: 'placement',
    risk: 'high',
    confidence: 0.41,
    evidence: [
      'Certificate validity is read on every roadside check (simulated).',
      'Strong consistency is required by NFR for revocations; cache staleness must be bounded.',
    ],
    expectedImpact: 'Simulated estimate: p95 from ~14 ms to ~3 ms. Risk: stale revocations if invalidation fails.',
    change: 'Add read-through projection certificate.validity → Redis with revocation events invalidating keys.',
    rollback: 'Remove projection binding; reads fall back to certificate.registry.',
    stage: 'Observe',
    before: { p95Ms: 14, cpuPct: 28, readsPerQuery: 3 },
    after: { p95Ms: 3, cpuPct: 26, readsPerQuery: 1 },
  },
]

export const OPTIMIZATION_HISTORY: OptimizationHistoryItem[] = [
  { id: 'h-9', at: '2026-11-21', title: 'BRIN index on audit_event(at)', outcome: 'verified', note: 'Simulated verification passed; investigative scans within target.' },
  { id: 'h-8', at: '2026-11-12', title: 'Redis maxmemory policy → volatile-lru', outcome: 'rolled-back', note: 'Rolled back: evicted non-TTL operator sets in simulation.' },
  { id: 'h-7', at: '2026-10-30', title: 'Denormalise operator_id into inspection', outcome: 'verified', note: 'Enabled operator-scoped range scans without join.' },
  { id: 'h-6', at: '2026-10-18', title: 'Hash-partition defect_finding', outcome: 'rejected', note: 'Rejected at Approve: interleave with parent preferred.' },
]

function buildMetrics(): MetricPoint[] {
  const points: MetricPoint[] = []
  for (let i = 0; i < 24; i++) {
    const h = String(i).padStart(2, '0')
    const wave = Math.sin((i / 24) * Math.PI * 2 - Math.PI / 2)
    const peak = i >= 9 && i <= 18 ? 1 : 0
    points.push({
      t: `${h}:00`,
      p95Ms: Math.round(26 + wave * 8 + peak * 14 + ((i * 7) % 5)),
      throughput: Math.round(900 + wave * 350 + peak * 600 + ((i * 13) % 90)),
      cpuPct: Math.round(38 + wave * 10 + peak * 18 + ((i * 3) % 6)),
      storageGb: Math.round((412 + i * 0.6) * 10) / 10,
    })
  }
  return points
}
export const METRICS: MetricPoint[] = buildMetrics()

export const CONNECTORS: Connector[] = [
  { id: 'core-postgresql', engineId: 'postgresql', name: 'vims-core', environment: 'staging', status: 'simulated', host: 'pg-core.<host-placeholder>:5432', secretRef: 'env:ADA_PG_CORE_DSN', capabilities: ['DDL', 'RLS', 'Logical replication'], lastCheck: '2026-12-04T09:30:00+05:30' },
  { id: 'inspection-cockroach', engineId: 'cockroachdb', name: 'vims-inspection', environment: 'staging', status: 'simulated', host: 'crdb.<host-placeholder>:26257', secretRef: 'env:ADA_CRDB_DSN', capabilities: ['DDL', 'Zone configs', 'Changefeeds'], lastCheck: '2026-12-04T09:30:00+05:30' },
  { id: 'status-redis', engineId: 'redis', name: 'vims-status', environment: 'staging', status: 'simulated', host: 'redis.<host-placeholder>:6379', secretRef: 'env:ADA_REDIS_URL', capabilities: ['Keyspace', 'ACL'], lastCheck: '2026-12-04T09:30:00+05:30' },
  { id: 'events-scylla', engineId: 'scylladb', name: 'vims-events', environment: 'staging', status: 'simulated', host: 'scylla.<host-placeholder>:9042', secretRef: 'env:ADA_SCYLLA_CREDS', capabilities: ['CQL DDL'], lastCheck: '2026-12-04T09:30:00+05:30' },
  { id: 'analytics-clickhouse', engineId: 'clickhouse', name: 'vims-analytics', environment: 'staging', status: 'unverified', host: 'clickhouse.<host-placeholder>:8443', secretRef: 'env:ADA_CLICKHOUSE_DSN', capabilities: ['DDL', 'Materialized views'] },
  { id: 'search-opensearch', engineId: 'opensearch', name: 'vims-search', environment: 'staging', status: 'simulated', host: 'search.<host-placeholder>:9200', secretRef: 'env:ADA_OPENSEARCH_CREDS', capabilities: ['Index templates'], lastCheck: '2026-12-04T09:30:00+05:30' },
  { id: 'vector-qdrant', engineId: 'qdrant', name: 'vims-vectors', environment: 'dev', status: 'not-configured', host: '—', secretRef: 'env:ADA_QDRANT_API_KEY', capabilities: ['Collections'] },
  { id: 'graph-neo4j', engineId: 'neo4j', name: 'vims-graph', environment: 'dev', status: 'not-configured', host: '—', secretRef: 'env:ADA_NEO4J_CREDS', capabilities: ['Constraints', 'Cypher'] },
  { id: 'archive-iceberg', engineId: 'iceberg', name: 'vims-archive', environment: 'staging', status: 'simulated', host: 'catalog.<host-placeholder>/iceberg', secretRef: 'env:ADA_ICEBERG_CATALOG_TOKEN', capabilities: ['Table create', 'Snapshots'], lastCheck: '2026-12-04T09:30:00+05:30' },
]

export const POLICIES: Policy[] = [
  { id: 'GOV-01', name: 'Data minimisation', category: 'Classification', description: 'Store only fields needed for the stated purpose. Personal identifiers are replaced with references or keyed hashes.', enforcement: 'hard', appliesTo: ['inspector', 'vehicle', 'audit_event'], status: 'passing', finding: 'Inspector name and phone removed in DBIR v3; plate and VIN stored as HMAC.' },
  { id: 'GOV-02', name: 'Operator isolation', category: 'Access', description: 'Operator-scoped data is only readable by principals of that operator. Enforced by RLS and by the binding layer.', enforcement: 'hard', appliesTo: ['vehicle', 'inspection', 'certificate', 'vehicle_status', 'defect_search'], status: 'passing', finding: 'Contract test operator_isolation generated for every operator-scoped store.' },
  { id: 'GOV-03', name: 'Personal data placement', category: 'Classification', description: 'Fields classified personal may only be placed in engines on the approved list. Free text must be redacted before search or vector indexing.', enforcement: 'hard', appliesTo: ['inspector', 'audit_event', 'defect_search', 'defect_embedding'], status: 'passing', finding: 'Revoked binding defects.notes_v1 (unredacted). Current index uses redacted notes.' },
  { id: 'GOV-04', name: 'In-country residency', category: 'Residency', description: 'Inspection and personal data must be stored in India regions. Template aligned to DPDP Act, 2023 obligations [CONFIRM: legal review].', enforcement: 'hard', appliesTo: ['all'], status: 'warning', finding: 'Iceberg archive bucket region not yet declared in connector config.' },
  { id: 'GOV-05', name: 'Tamper-evident audit', category: 'Audit', description: 'Audit records are append-only and hash-chained. No role may update or delete them.', enforcement: 'hard', appliesTo: ['audit_event'], status: 'passing', finding: 'UPDATE/DELETE/TRUNCATE revoked; hash chain verified in contract test.' },
  { id: 'GOV-06', name: 'Retention schedule', category: 'Retention', description: 'Inspection records kept 7 years, then purged from hot stores and archive.', enforcement: 'hard', appliesTo: ['inspection', 'certificate', 'inspection_archive', 'inspection_fact'], status: 'warning', finding: 'Statutory retention period not confirmed: [CONFIRM: retention period with regulator].' },
  { id: 'GOV-07', name: 'Change approval', category: 'Change control', description: 'Binding changes and deployments require change-board approval. Unapproved bindings fail closed.', enforcement: 'hard', appliesTo: ['bindings'], status: 'passing', finding: '1 binding pending approval; resolutions denied until approved.' },
  { id: 'GOV-08', name: 'Cost guardrail', category: 'Change control', description: 'Recommendations that raise estimated storage cost by more than 20% need finance review.', enforcement: 'advisory', appliesTo: ['recommendations'], status: 'passing', finding: 'No open recommendation exceeds the guardrail (simulated estimate).' },
]

export const ENGINE_HEALTH: EngineHealth[] = [
  { engineId: 'postgresql', status: 'healthy', p95Ms: 11, connections: 142, storageGb: 86, replicationLagMs: 40 },
  { engineId: 'cockroachdb', status: 'healthy', p95Ms: 29, connections: 310, storageGb: 214, replicationLagMs: 0 },
  { engineId: 'redis', status: 'healthy', p95Ms: 1, connections: 520, storageGb: 3, replicationLagMs: 5 },
  { engineId: 'scylladb', status: 'degraded', p95Ms: 34, connections: 96, storageGb: 158, replicationLagMs: 120 },
  { engineId: 'clickhouse', status: 'unknown', p95Ms: 0, connections: 0, storageGb: 0, replicationLagMs: 0 },
  { engineId: 'opensearch', status: 'healthy', p95Ms: 120, connections: 48, storageGb: 72, replicationLagMs: 900 },
  { engineId: 'iceberg', status: 'healthy', p95Ms: 0, connections: 4, storageGb: 640, replicationLagMs: 0 },
]

export const ALERTS: Alert[] = [
  { id: 'al-5', at: '2026-12-04T09:36:00+05:30', severity: 'warning', source: 'ScyllaDB · vims-events', message: 'Read latency on status_event history scans above simulated baseline (rec-103 open).' },
  { id: 'al-4', at: '2026-12-04T09:20:00+05:30', severity: 'critical', source: 'Connector · analytics-clickhouse', message: 'Connector unverified; dependent deployment and binding blocked.' },
  { id: 'al-3', at: '2026-12-04T08:55:00+05:30', severity: 'info', source: 'Binding runtime', message: '3 resolutions denied in last hour (fail-closed working as designed).' },
  { id: 'al-2', at: '2026-12-03T22:10:00+05:30', severity: 'warning', source: 'Governance · GOV-04', message: 'Archive bucket region not declared.' },
]

export const TRACE: TraceSpan[] = [
  { id: 's1', name: 'GET /operators/{id}/inspections', service: 'inspections-api', startMs: 0, durationMs: 46, status: 'ok' },
  { id: 's2', name: 'authorize(op-7f3a, inspections.read)', service: 'policy', startMs: 1, durationMs: 3, status: 'ok' },
  { id: 's3', name: 'resolve inspection.records', service: 'binding-runtime', startMs: 4, durationMs: 2, status: 'ok' },
  { id: 's4', name: 'SELECT … FROM inspection', service: 'cockroachdb', startMs: 7, durationMs: 31, status: 'ok' },
  { id: 's5', name: 'audit append', service: 'postgresql', startMs: 39, durationMs: 5, status: 'ok' },
]

export const ARCHITECTURE_HISTORY: ArchitectureVersion[] = [
  {
    id: 'v4',
    version: 'v4',
    at: '2026-11-28T10:44:00+05:30',
    author: 'ADA compiler · approved by change-board',
    summary: 'Monthly partitioning and operator/time index for Inspection after placement review.',
    status: 'current',
    changes: [
      { kind: 'changed', text: 'Inspection: monthly range partitions, zone config pinned to India regions' },
      { kind: 'added', text: 'Index inspection_operator_time_idx' },
      { kind: 'changed', text: 'Binding inspection.records → v3' },
    ],
    placements: {},
  },
  {
    id: 'v3',
    version: 'v3',
    at: '2026-11-03T15:20:00+05:30',
    author: 'ADA compiler · approved by change-board',
    summary: 'Governance fixes: redacted defect search, inspector data minimisation, vector search added.',
    status: 'superseded',
    changes: [
      { kind: 'removed', text: 'Inspector.name, Inspector.phone (GOV-01)' },
      { kind: 'added', text: 'DefectEmbedding on Qdrant' },
      { kind: 'changed', text: 'DefectSearchDoc indexes redacted notes only (GOV-03)' },
    ],
    placements: { defect_embedding: 'qdrant' },
  },
  {
    id: 'v2',
    version: 'v2',
    at: '2026-10-14T11:02:00+05:30',
    author: 'ADA compiler · approved by change-board',
    summary: 'HA and analytics: Inspection moved to distributed SQL; status split into cache + event history.',
    status: 'superseded',
    changes: [
      { kind: 'changed', text: 'Inspection, DefectFinding: PostgreSQL → CockroachDB' },
      { kind: 'changed', text: 'VehicleStatus: PostgreSQL → Redis' },
      { kind: 'added', text: 'InspectionFact (ClickHouse), InspectionArchive (Iceberg), FleetLease (Neo4j)' },
    ],
    placements: { inspection: 'cockroachdb', defect: 'cockroachdb', vehicle_status: 'redis' },
  },
  {
    id: 'v1',
    version: 'v1',
    at: '2026-09-02T09:15:00+05:30',
    author: 'ADA compiler',
    summary: 'Initial single-engine baseline on PostgreSQL.',
    status: 'superseded',
    changes: [{ kind: 'added', text: '9 entities on PostgreSQL; StatusEvent on ScyllaDB' }],
    placements: { inspection: 'postgresql', defect: 'postgresql', vehicle_status: 'postgresql' },
  },
]
