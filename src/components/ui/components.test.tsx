import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { Async, DemoBadge, ErrorState, Tabs } from './primitives'
import { ConfirmDialog } from './ConfirmDialog'
import { EngineChip } from './EngineChip'

describe('DemoBadge', () => {
  it('labels simulated content visibly and explains it', () => {
    render(<DemoBadge label="Simulated" />)
    expect(screen.getByText('Simulated')).toBeVisible()
    expect(screen.getByRole('tooltip', { hidden: true })).toHaveTextContent(/Not measured on, or connected to, any real system/)
  })
})

describe('Tabs', () => {
  function Harness() {
    const [v, setV] = useState<'a' | 'b'>('a')
    return (
      <>
        <Tabs value={v} onChange={setV} tabs={[{ id: 'a', label: 'Alpha', count: 2 }, { id: 'b', label: 'Beta' }]} />
        <p>current:{v}</p>
      </>
    )
  }
  it('marks the selected tab and switches on click', async () => {
    render(<Harness />)
    expect(screen.getByRole('tab', { name: /Alpha/ })).toHaveAttribute('aria-selected', 'true')
    await userEvent.click(screen.getByRole('tab', { name: 'Beta' }))
    expect(screen.getByRole('tab', { name: 'Beta' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByText('current:b')).toBeInTheDocument()
  })
})

describe('Async', () => {
  const base = { reload: vi.fn() }
  it('shows a loading state while data is undefined', () => {
    render(<Async state={{ ...base, data: undefined, loading: true, error: undefined }}>{() => <p>loaded</p>}</Async>)
    expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument()
    expect(screen.queryByText('loaded')).not.toBeInTheDocument()
  })
  it('shows an error state with a working retry', async () => {
    const reload = vi.fn()
    render(<Async state={{ reload, data: undefined, loading: false, error: new Error('boom') }}>{() => <p>loaded</p>}</Async>)
    expect(screen.getByRole('alert')).toHaveTextContent('boom')
    await userEvent.click(screen.getByRole('button', { name: /Retry/ }))
    expect(reload).toHaveBeenCalledOnce()
  })
  it('renders children with data', () => {
    render(<Async state={{ ...base, data: 3, loading: false, error: undefined }}>{(n) => <p>value {n}</p>}</Async>)
    expect(screen.getByText('value 3')).toBeInTheDocument()
  })
})

describe('ErrorState', () => {
  it('omits the retry button when no handler is given', () => {
    render(<ErrorState error={new Error('x')} />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})

describe('ConfirmDialog', () => {
  const setup = (open = true) => {
    const onConfirm = vi.fn()
    const onCancel = vi.fn()
    render(<ConfirmDialog open={open} title="Delete it?" description="This cannot be undone." confirmLabel="Delete" onConfirm={onConfirm} onCancel={onCancel} />)
    return { onConfirm, onCancel }
  }

  it('renders nothing when closed', () => {
    setup(false)
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('focuses Cancel by default so a stray Enter does not confirm', () => {
    setup()
    expect(screen.getByRole('alertdialog', { name: 'Delete it?' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus()
  })

  it('confirms only through the confirm button', async () => {
    const { onConfirm, onCancel } = setup()
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(onConfirm).toHaveBeenCalledOnce()
    expect(onCancel).not.toHaveBeenCalled()
  })

  it('cancels on Escape', async () => {
    const { onConfirm, onCancel } = setup()
    await userEvent.keyboard('{Escape}')
    expect(onCancel).toHaveBeenCalled()
    expect(onConfirm).not.toHaveBeenCalled()
  })
})

describe('EngineChip', () => {
  it('renders the engine name', () => {
    render(<EngineChip id="postgresql" name="PostgreSQL" />)
    expect(screen.getByText('PostgreSQL')).toBeInTheDocument()
  })
})
