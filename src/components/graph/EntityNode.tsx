import { memo } from 'react'
import { Handle, Position, type Node, type NodeProps } from '@xyflow/react'
import { KeyRound, Lock } from 'lucide-react'
import { DOMAIN_COLORS, engineColor } from '@/lib/engineStyle'
import { cn } from '@/lib/utils'

export type EntityNodeData = {
  name: string
  domain: string
  attributes: number
  pk: string
  engineId?: string
  engineName?: string
  classification: string
  dimmed: boolean
  highlighted: boolean
}

export type EntityNodeType = Node<EntityNodeData, 'entity'>

function EntityNodeImpl({ data, selected }: NodeProps<EntityNodeType>) {
  const dc = DOMAIN_COLORS[data.domain] ?? '#929db2'
  return (
    <div
      className={cn(
        'w-[220px] rounded-lg border bg-panel text-left shadow-lg shadow-black/30 transition-opacity',
        selected ? 'border-accent ring-2 ring-accent/30' : data.highlighted ? 'border-accent2/70' : 'border-line',
        data.dimmed && 'opacity-30',
      )}
    >
      <Handle type="target" position={Position.Left} className="!size-2 !border-line !bg-bg2" />
      <div className="flex items-center gap-2 border-b border-line-soft px-3 py-2">
        <span className="size-2 rounded-[2px]" style={{ background: dc }} aria-hidden />
        <span className="truncate text-[12.5px] font-semibold text-ink">{data.name}</span>
        {(data.classification === 'personal' || data.classification === 'confidential') && (
          <Lock size={11} className={data.classification === 'personal' ? 'ml-auto text-[#e86b9a]' : 'ml-auto text-warning'} aria-label={data.classification} />
        )}
      </div>
      <div className="space-y-1 px-3 py-2 text-[11px] text-muted">
        <div className="flex items-center gap-1.5 font-mono">
          <KeyRound size={10} className="text-warning" />
          <span className="truncate">{data.pk}</span>
        </div>
        <div className="flex items-center justify-between">
          <span>
            {data.domain} · {data.attributes} attrs
          </span>
          {data.engineId && (
            <span className="rounded px-1 text-[10px] font-medium" style={{ color: engineColor(data.engineId), background: `${engineColor(data.engineId)}1a` }}>
              {data.engineName}
            </span>
          )}
        </div>
      </div>
      <Handle type="source" position={Position.Right} className="!size-2 !border-line !bg-bg2" />
    </div>
  )
}

export const EntityNode = memo(EntityNodeImpl)
