/** Stable colour per engine for graphs and chips. Purely visual. */
const COLORS: Record<string, string> = {
  postgresql: '#6f9cff',
  mysql: '#4fb3d9',
  sqlserver: '#d9756c',
  cockroachdb: '#8b7cff',
  spanner: '#7aa7ff',
  mongodb: '#4fc27a',
  cassandra: '#5fb0c9',
  scylladb: '#36cfc9',
  redis: '#ff7a6b',
  neo4j: '#3fb6a8',
  opensearch: '#4aa3df',
  qdrant: '#e86b9a',
  clickhouse: '#f4d060',
  timescaledb: '#f4b860',
  iceberg: '#7fd1f5',
}
export const engineColor = (id: string) => COLORS[id] ?? '#929db2'

export const DOMAIN_COLORS: Record<string, string> = {
  Fleet: '#6f9cff',
  Inspection: '#8b7cff',
  Compliance: '#f4b860',
  Telemetry: '#36cfc9',
  Analytics: '#35c98a',
  Identity: '#e86b9a',
}
