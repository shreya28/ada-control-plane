import { engineColor } from '@/lib/engineStyle'
import { cn } from '@/lib/utils'

export function EngineChip({ id, name, className }: { id: string; name: string; className?: string }) {
  const c = engineColor(id)
  return (
    <span
      className={cn('inline-flex items-center gap-1.5 whitespace-nowrap rounded-[5px] border px-1.5 py-[1px] text-[11.5px] font-medium leading-[18px]', className)}
      style={{ borderColor: `${c}55`, background: `${c}14`, color: c }}
    >
      <span aria-hidden className="size-1.5 rounded-[2px]" style={{ background: c }} />
      {name}
    </span>
  )
}
