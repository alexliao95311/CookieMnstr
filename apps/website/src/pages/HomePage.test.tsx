import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { HomePage } from './HomePage'

function LocationProbe() {
  const location = useLocation()
  return <div data-testid="location">{location.pathname}</div>
}

function renderWithProviders(ui: ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<>{ui}<LocationProbe /></>} />
          <Route path="/websites/:domain" element={<LocationProbe />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('HomePage', () => {
  it('navigates to a profile when searching a domain', async () => {
    const user = userEvent.setup()
    renderWithProviders(<HomePage />)

    await user.type(screen.getByLabelText(/search by domain/i), 'transparent-demo.com')
    await user.click(screen.getByRole('button', { name: /view profile/i }))

    expect(screen.getByTestId('location').textContent).toBe('/websites/transparent-demo.com')
  })
})
