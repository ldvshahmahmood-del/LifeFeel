import { beforeEach, describe, expect, it } from 'vitest'
import { repository } from '../../repositories'
import * as T from './teacherService'
import { filterAttempts, toCSV, reportRows, dashboardStats, attentionList, accuracyOf, completionByActivity, pointsByDay } from '../reports/reportService'
import { getStudentProgress } from '../progress/progressService'
import { activities } from '../../modules'

const TEACHER = 'u-teacher-1'
beforeEach(async () => { await repository._resetForTests() })

describe('teacher permissions', () => {
  it('lists only assigned students', async () => {
    expect((await T.listMyStudents(TEACHER)).map((s) => s.id).sort()).toEqual(['u-student-1', 'u-student-2', 'u-student-3'])
  })
  it('refuses when a student account calls teacher functions', async () => {
    await expect(T.listMyStudents('u-student-1')).rejects.toThrow(T.PermissionError)
    await expect(T.assignActivity('u-student-1', 'u-student-2', 'literacy-letters')).rejects.toThrow(T.PermissionError)
    await expect(T.saveRewardDefinition('u-student-1', { title: 'x', value: 5 })).rejects.toThrow(T.PermissionError)
  })
  it('refuses access to a student outside the teacher class', async () => {
    await repository.listStudents() // forces the demo DB to be seeded
    const db = JSON.parse(localStorage.getItem('ppdk.demo.db.v1'))
    db.teacherStudents = db.teacherStudents.filter((t) => t.studentId !== 'u-student-3')
    localStorage.setItem('ppdk.demo.db.v1', JSON.stringify(db))
    await expect(T.getStudentDetail(TEACHER, 'u-student-3')).rejects.toThrow('not in your class')
    await expect(T.grantRewardManually(TEACHER, 'u-student-3', 'r-star-gold')).rejects.toThrow(T.PermissionError)
  })
})

describe('student detail, assignments and rewards', () => {
  it('returns history, category progress and reward history', async () => {
    const d = await T.getStudentDetail(TEACHER, 'u-student-1')
    expect(d.attempts.length).toBe(3)
    expect(d.totalPoints).toBe(120)
    expect(d.rewardHistory.length).toBe(4)
    expect(d.byCategory.find((c) => c.category === 'social').completed).toBe(2)
  })
  it('assigned activities appear first on the student recommendations, without duplicates', async () => {
    expect(await T.assignActivity(TEACHER, 'u-student-2', 'cognitive-shapes', 'Try this')).toBe(true)
    expect(await T.assignActivity(TEACHER, 'u-student-2', 'cognitive-shapes')).toBe(false)
    const p = await getStudentProgress('u-student-2')
    expect(p.recommended[0]).toMatchObject({ id: 'cognitive-shapes', assigned: true })
  })
  it('validates reward input and grants existing qualifiers exactly once', async () => {
    await expect(T.saveRewardDefinition(TEACHER, { title: '', value: 5 })).rejects.toThrow()
    await expect(T.saveRewardDefinition(TEACHER, { title: 'X', value: -3 })).rejects.toThrow('whole number')
    await T.saveRewardDefinition(TEACHER, { title: 'Starter', value: 10, icon: '🌱' })
    expect(await T.reevaluateClassRewards(TEACHER)).toBe(3)
    expect(await T.reevaluateClassRewards(TEACHER)).toBe(0)
  })
  it('manual award is duplicate-safe', async () => {
    expect(await T.grantRewardManually(TEACHER, 'u-student-3', 'r-star-gold')).toBe(true)
    expect(await T.grantRewardManually(TEACHER, 'u-student-3', 'r-star-gold')).toBe(false)
  })
})

describe('reports', () => {
  it('filters by student, category, date range and sample flag', async () => {
    const { attempts } = await T.loadClassData(TEACHER)
    expect(filterAttempts(attempts, { studentId: 'u-student-2' })).toHaveLength(2)
    expect(filterAttempts(attempts, { category: 'social' })).toHaveLength(3)
    expect(filterAttempts(attempts, { from: '2026-12-19', to: '2026-12-20' })).toHaveLength(1)
    expect(filterAttempts(attempts, { includeSample: false })).toHaveLength(0)
  })
  it('computes accuracy, dashboard stats and attention list from stored data', async () => {
    const { students, attempts } = await T.loadClassData(TEACHER)
    expect(accuracyOf(attempts.filter((a) => a.studentId === 'u-student-2'))).toBe(38) // 3/8
    const now = new Date('2026-12-20T12:00:00Z')
    const s = dashboardStats(students, attempts, now)
    expect(s).toMatchObject({ totalStudents: 3, completedActivities: 6 })
    expect(s.activeStudents).toBe(3)
    const att = attentionList(students, attempts, now)
    expect(att.map((x) => x.student.id)).toEqual(['u-student-2'])
    expect(attentionList(students, attempts, new Date('2027-01-30')).length).toBe(3)
  })
  it('computes completion rates and points per day', async () => {
    const { students, attempts } = await T.loadClassData(TEACHER)
    const c = completionByActivity(attempts, activities, students.map((s) => s.id)).find((x) => x.activityId === 'emotions-faces')
    expect(c).toMatchObject({ completed: 2, of: 3, rate: 67 })
    expect(pointsByDay(attempts).reduce((s, d) => s + d.points, 0)).toBe(attempts.reduce((s, a) => s + a.score, 0))
  })
  it('exports CSV, marks sample data and neutralises formula injection', async () => {
    const { students, attempts } = await T.loadClassData(TEACHER)
    const csv = toCSV(reportRows(attempts, students, activities))
    expect(csv.split('\r\n')).toHaveLength(7)
    expect(csv).toContain('Sample')
    const evil = toCSV([{ date: 'd', student: '=HYPERLINK("x")', activity: 'a,b', category: 'c', score: 1, maxScore: 1, firstTry: 1, questions: 1, seconds: 1, sample: false }])
    expect(evil).toContain(`"'=HYPERLINK(""x"")"`)
    expect(evil).toContain('"a,b"')
  })
})
