import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import Architect from './Architect'

const renderPage = () =>
  render(
    <MemoryRouter>
      <Architect />
    </MemoryRouter>,
  )

describe('Architect studio', () => {
  it('loads the sample brief and states that extraction is simulated', async () => {
    renderPage()
    const brief = await screen.findByLabelText('Requirements brief')
    await screen.findByDisplayValue(/Vehicle Inspection Management System/)
    expect(brief).toBeInTheDocument()
    expect(screen.getByText(/No language model is called/)).toBeInTheDocument()
    expect(screen.getByText('No analysis yet')).toBeInTheDocument()
  })

  it('runs staged extraction through to engine suggestions', async () => {
    renderPage()
    await screen.findByDisplayValue(/Vehicle Inspection Management System/)
    await userEvent.click(screen.getAllByRole('button', { name: /Analyse requirements/ })[0]!)
    expect(await screen.findByText('Engine suggestions', { selector: 'h3' }, { timeout: 6000 })).toBeInTheDocument()
    expect(screen.getByText('Open questions')).toBeInTheDocument()
    expect(screen.getByText('99.95%')).toBeInTheDocument()
  })

  it('disables analysis for an empty brief', async () => {
    renderPage()
    const brief = await screen.findByLabelText('Requirements brief')
    await screen.findByDisplayValue(/Vehicle Inspection/)
    await userEvent.clear(brief)
    expect(screen.getAllByRole('button', { name: /Analyse requirements/ })[0]).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: /Reset to sample/ }))
    expect(screen.getByDisplayValue(/Vehicle Inspection/)).toBeInTheDocument()
  })

  it('shows an empty state when no known entities are found', async () => {
    renderPage()
    const brief = await screen.findByLabelText('Requirements brief')
    await screen.findByDisplayValue(/Vehicle Inspection/)
    await userEvent.clear(brief)
    await userEvent.type(brief, 'A recipe app for sharing desserts with friends.')
    await userEvent.click(screen.getAllByRole('button', { name: /Analyse requirements/ })[0]!)
    expect(await screen.findByText('No known entities detected', {}, { timeout: 6000 })).toBeInTheDocument()
  })
})
