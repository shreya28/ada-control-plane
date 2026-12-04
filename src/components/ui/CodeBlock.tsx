import { useState } from 'react'
import { Highlight, type PrismTheme } from 'prism-react-renderer'
import { Check, Copy } from 'lucide-react'
import { cn } from '@/lib/utils'

const theme: PrismTheme = {
  plain: { color: '#d7dcea', backgroundColor: 'transparent' },
  styles: [
    { types: ['comment', 'prolog', 'doctype', 'cdata'], style: { color: '#5d6880', fontStyle: 'italic' } },
    { types: ['keyword', 'builtin', 'important', 'atrule'], style: { color: '#a99dff' } },
    { types: ['string', 'char', 'attr-value', 'inserted'], style: { color: '#36cfc9' } },
    { types: ['number', 'boolean', 'constant'], style: { color: '#f4b860' } },
    { types: ['function', 'class-name'], style: { color: '#8fb3ff' } },
    { types: ['property', 'attr-name', 'tag'], style: { color: '#b3c2e6' } },
    { types: ['operator', 'punctuation'], style: { color: '#7f8aa3' } },
    { types: ['deleted'], style: { color: '#ff6b7a' } },
  ],
}

const SUPPORTED = new Set(['sql', 'json', 'yaml', 'markdown', 'python', 'go', 'clike', 'javascript'])

export function CodeBlock({ code, language, className, maxHeight = 520 }: { code: string; language: string; className?: string; maxHeight?: number }) {
  const [copied, setCopied] = useState(false)
  const lang = SUPPORTED.has(language) ? language : language === 'hcl' || language === 'cypher' ? 'clike' : 'markdown'
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1400)
    } catch {
      setCopied(false)
    }
  }
  return (
    <div className={cn('relative rounded-lg border border-line-soft bg-[#0b0f18]', className)}>
      <button
        type="button"
        onClick={copy}
        aria-label="Copy code"
        className="absolute top-2 right-2 z-10 inline-flex items-center gap-1 rounded-md border border-line bg-panel px-2 py-1 text-[11px] text-muted hover:text-ink"
      >
        {copied ? <Check size={12} className="text-success" /> : <Copy size={12} />}
        {copied ? 'Copied' : 'Copy'}
      </button>
      <Highlight code={code.trimEnd()} language={lang} theme={theme}>
        {({ className: cls, style, tokens, getLineProps, getTokenProps }) => (
          <pre className={cn(cls, 'overflow-auto p-4 font-mono text-[12px] leading-[1.65]')} style={{ ...style, maxHeight }}>
            {tokens.map((line, i) => (
              <div key={i} {...getLineProps({ line })}>
                <span className="mr-4 inline-block w-6 text-right text-faint select-none">{i + 1}</span>
                {line.map((token, k) => (
                  <span key={k} {...getTokenProps({ token })} />
                ))}
              </div>
            ))}
          </pre>
        )}
      </Highlight>
    </div>
  )
}
