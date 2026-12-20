import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { beforeEach, describe, it, expect } from 'vitest'
import { AuthProvider } from '../../contexts/AuthContext'
import ProtectedRoute from './ProtectedRoute'
import { repository } from '../../repositories'
import { login, logout } from '../../services/auth/authService'

const app = (path) => (
  <MemoryRouter initialEntries={[path]}>
    <AuthProvider>
      <Routes>
        <Route path="/teacher" element={<ProtectedRoute role="teacher"><p>TEACHER AREA</p></ProtectedRoute>} />
        <Route path="/teacher/login" element={<p>TEACHER LOGIN</p>} />
        <Route path="/student" element={<p>STUDENT HOME</p>} />
      </Routes>
    </AuthProvider>
  </MemoryRouter>
)

beforeEach(async () => { await repository._resetForTests(); sessionStorage.clear() })

describe('ProtectedRoute (role separation)', () => {
  it('sends an anonymous visitor to login', async () => {
    render(app('/teacher'))
    await waitFor(() => expect(screen.getByText('TEACHER LOGIN')).toBeInTheDocument())
  })
  it('sends a student away from teacher pages', async () => {
    await login('aisyah', '1111', 'student')
    render(app('/teacher'))
    await waitFor(() => expect(screen.getByText('STUDENT HOME')).toBeInTheDocument())
    expect(screen.queryByText('TEACHER AREA')).toBeNull()
  })
  it('lets a teacher in, and not after logout', async () => {
    await login('teacher.nadia', 'Teach-2026', 'teacher')
    const { unmount } = render(app('/teacher'))
    await waitFor(() => expect(screen.getByText('TEACHER AREA')).toBeInTheDocument())
    unmount(); await logout()
    render(app('/teacher'))
    await waitFor(() => expect(screen.getByText('TEACHER LOGIN')).toBeInTheDocument())
  })
})
