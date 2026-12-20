import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import ChoiceActivity from './ChoiceActivity'
import { getActivity } from '../../../modules'

const prefs = { audioInstructions: false, soundEffects: false }

describe('ChoiceActivity', () => {
  it('handles a wrong answer positively, then a right one, then completes', async () => {
    const onComplete = vi.fn()
    const activity = getActivity('numeracy-more') // 2 questions
    render(<ChoiceActivity activity={activity} prefs={prefs} onComplete={onComplete} />)

    await userEvent.click(screen.getByRole('button', { name: /1 star/ })) // wrong
    expect(screen.getByRole('status')).toHaveTextContent(/not quite yet/i)
    expect(screen.queryByText(/wrong|bad|fail/i)).toBeNull()
    expect(screen.getByRole('button', { name: /1 star/ })).toHaveAttribute('aria-disabled', 'true')

    await userEvent.click(screen.getByRole('button', { name: /3 stars/ })) // right
    expect(screen.getByRole('status')).toHaveTextContent(/great job/i)
    await userEvent.click(screen.getByRole('button', { name: /next/i }))

    await userEvent.click(screen.getByRole('button', { name: /4 balls/ }))
    await userEvent.click(screen.getByRole('button', { name: /finish/i }))

    expect(onComplete).toHaveBeenCalledTimes(1)
    const { answers } = onComplete.mock.calls[0][0]
    expect(answers).toEqual([
      { questionId: 'q1', selectedOptionId: 'a', tries: 2 },
      { questionId: 'q2', selectedOptionId: 'b', tries: 1 },
    ])
  })

  it('offers a Listen again control and does not rely on colour alone', async () => {
    render(<ChoiceActivity activity={getActivity('numeracy-more')} prefs={prefs} onComplete={() => {}} />)
    expect(screen.getByRole('button', { name: /listen again/i })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /1 star/ }))
    expect(screen.getByText(/try another/i)).toBeInTheDocument() // text + icon, not just colour
  })
})
