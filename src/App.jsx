import { Routes, Route } from 'react-router-dom'
import { lazy, Suspense } from 'react'
import Home from './pages/Home'
import NotFound from './pages/NotFound'
import StudentLogin from './pages/auth/StudentLogin'
import TeacherLogin from './pages/auth/TeacherLogin'
import StudentShell from './components/layout/StudentShell'
import TeacherShell from './components/layout/TeacherShell'
import ProtectedRoute from './components/common/ProtectedRoute'

// Pages are lazy-loaded (QA4: smaller first load). Role separation: ProtectedRoute.
const Dashboard = lazy(() => import('./pages/student/Dashboard'))
const Category = lazy(() => import('./pages/student/Category'))
const Play = lazy(() => import('./pages/student/Play'))
const Rewards = lazy(() => import('./pages/student/Rewards'))
const Settings = lazy(() => import('./pages/student/Settings'))
const TDashboard = lazy(() => import('./pages/teacher/Dashboard'))
const TStudents = lazy(() => import('./pages/teacher/Students'))
const TStudentDetail = lazy(() => import('./pages/teacher/StudentDetail'))
const TActivities = lazy(() => import('./pages/teacher/Activities'))
const TRewards = lazy(() => import('./pages/teacher/Rewards'))
const TReports = lazy(() => import('./pages/teacher/Reports'))

export default function App() {
  return (
    <Suspense fallback={<p className="p-8 text-center text-xl" role="status">Loading…</p>}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/student/login" element={<StudentLogin />} />
        <Route path="/student" element={<ProtectedRoute role="student"><StudentShell /></ProtectedRoute>}>
          <Route index element={<Dashboard />} />
          <Route path="learn/:category" element={<Category />} />
          <Route path="play/:activityId" element={<Play />} />
          <Route path="rewards" element={<Rewards />} />
          <Route path="settings" element={<Settings />} />
        </Route>
        <Route path="/teacher/login" element={<TeacherLogin />} />
        <Route path="/teacher" element={<ProtectedRoute role="teacher"><TeacherShell /></ProtectedRoute>}>
          <Route index element={<TDashboard />} />
          <Route path="students" element={<TStudents />} />
          <Route path="students/:studentId" element={<TStudentDetail />} />
          <Route path="activities" element={<TActivities />} />
          <Route path="rewards" element={<TRewards />} />
          <Route path="reports" element={<TReports />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  )
}
