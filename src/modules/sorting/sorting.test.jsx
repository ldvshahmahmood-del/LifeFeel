import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { getActivity, activitiesIn } from '../index'
import { activityTypes } from '../../components/activities/registry'

describe('sorting module (added without touching existing files)', () => {
  it('is discovered by the module registry and the type registry automatically', () => {
    expect(getActivity('cognitive-sort-habitat')).toMatchObject({ type: 'sort', category: 'cognitive' })
    expect(activitiesIn('cognitive').map((a) => a.id)).toContain('cognitive-sort-habitat')
    expect(typeof activityTypes.sort).toBe('function')
  })
  it('has a valid answer for every item', () => {
    for (const q of getActivity('cognitive-sort-habitat').questions) expect(q.options.map((o) => o.id)).toContain(q.answer)
  })
  it('plays through, accepting a retry, and reports the same answer format as other activities', async () => {
    const Sort = activityTypes.sort
    const onComplete = vi.fn()
    render(<Sort activity={getActivity('cognitive-sort-habitat')} prefs={{ audioInstructions: false, soundEffects: false }} onComplete={onComplete} />)
    await userEvent.click(screen.getByRole('button', { name: /Water/ })) // cow: wrong
    expect(screen.getByText(/not quite yet/i)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /Land/ }))
    await userEvent.click(screen.getByRole('button', { name: /Next/ }))
    const plan = ['Water', 'Land', 'Water', 'Water']
    for (let i = 0; i < plan.length; i++) {
      await userEvent.click(screen.getByRole('button', { name: new RegExp(plan[i]) }))
      await userEvent.click(screen.getByRole('button', { name: i === plan.length - 1 ? /Finish/ : /Next/ }))
    }
    const { answers } = onComplete.mock.calls[0][0]
    expect(answers).toHaveLength(5)
    expect(answers[0]).toEqual({ questionId: 'q1', selectedOptionId: 'land', tries: 2 })
  })
})
