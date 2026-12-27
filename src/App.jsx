import { Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './layouts/AppLayout.jsx';
import { AuthLayout } from './layouts/AuthLayout.jsx';
import { AdminDashboardPage } from './pages/AdminDashboardPage.jsx';
import { AdminUsersPage } from './pages/AdminUsersPage.jsx';
import { CalendarPage } from './pages/CalendarPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { FlashcardDetailPage } from './pages/FlashcardDetailPage.jsx';
import { FlashcardReviewPage } from './pages/FlashcardReviewPage.jsx';
import { FlashcardsPage } from './pages/FlashcardsPage.jsx';
import { FocusPage } from './pages/FocusPage.jsx';
import { HabitDetailPage } from './pages/HabitDetailPage.jsx';
import { HabitsPage } from './pages/HabitsPage.jsx';
import { LandingPage } from './pages/LandingPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { NoteDetailPage } from './pages/NoteDetailPage.jsx';
import { NotesPage } from './pages/NotesPage.jsx';
import { NotificationsPage } from './pages/NotificationsPage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';
import { SettingsPage } from './pages/SettingsPage.jsx';
import { TasksPage } from './pages/TasksPage.jsx';
import { WeeklyReviewPage } from './pages/WeeklyReviewPage.jsx';
import { useAuth } from './context/AuthContext.jsx';
import { AdminRoute } from './components/AdminRoute.jsx';
import { GuestRoute } from './components/GuestRoute.jsx';
import { ProtectedRoute } from './components/ProtectedRoute.jsx';
import { LoadingScreen } from './components/LoadingScreen.jsx';

export default function App() {
  const { isLoading } = useAuth();

  if (isLoading) {
    return <LoadingScreen />;
  }

  return (
    <Routes>
      <Route element={<AuthLayout />}>
        <Route
          path="/login"
          element={<GuestRoute><LoginPage /></GuestRoute>}
        />
        <Route
          path="/register"
          element={<GuestRoute><RegisterPage /></GuestRoute>}
        />
      </Route>

      <Route element={<AppLayout />}>
        <Route
          path="/dashboard"
          element={<ProtectedRoute><DashboardPage /></ProtectedRoute>}
        />
        <Route
          path="/tasks"
          element={<ProtectedRoute><TasksPage /></ProtectedRoute>}
        />
        <Route
          path="/calendar"
          element={<ProtectedRoute><CalendarPage /></ProtectedRoute>}
        />
        <Route
          path="/notes"
          element={<ProtectedRoute><NotesPage /></ProtectedRoute>}
        />
        <Route
          path="/notes/:id"
          element={<ProtectedRoute><NoteDetailPage /></ProtectedRoute>}
        />
        <Route
          path="/flashcards"
          element={<ProtectedRoute><FlashcardsPage /></ProtectedRoute>}
        />
        <Route
          path="/flashcards/review"
          element={<ProtectedRoute><FlashcardReviewPage /></ProtectedRoute>}
        />
        <Route
          path="/flashcards/:id"
          element={<ProtectedRoute><FlashcardDetailPage /></ProtectedRoute>}
        />
        <Route
          path="/habits"
          element={<ProtectedRoute><HabitsPage /></ProtectedRoute>}
        />
        <Route
          path="/habits/:id"
          element={<ProtectedRoute><HabitDetailPage /></ProtectedRoute>}
        />
        <Route
          path="/focus"
          element={<ProtectedRoute><FocusPage /></ProtectedRoute>}
        />
        <Route
          path="/weekly-review"
          element={<ProtectedRoute><WeeklyReviewPage /></ProtectedRoute>}
        />
        <Route
          path="/notifications"
          element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>}
        />
        <Route
          path="/settings"
          element={<ProtectedRoute><SettingsPage /></ProtectedRoute>}
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <AdminRoute><AdminDashboardPage /></AdminRoute>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/users"
          element={
            <ProtectedRoute>
              <AdminRoute><AdminUsersPage /></AdminRoute>
            </ProtectedRoute>
          }
        />
      </Route>

      <Route path="/" element={<LandingPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
