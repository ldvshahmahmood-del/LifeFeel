import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { loadClassData } from '../services/teacher/teacherService'

// Loads the teacher's own students and their attempts (never other classes' data).
export function useClassData() {
  const { user } = useAuth()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const reload = useCallback(
    () => loadClassData(user.id).then(setData).catch((e) => setError(e.message)),
    [user.id],
  )
  useEffect(() => { reload() }, [reload])
  return { data, error, reload }
}
