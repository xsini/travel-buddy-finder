/**
 * Маршруты приложения.
 *
 * Все разделы, кроме /auth, вложены в ProtectedRoute и требуют входа.
 * Неизвестный адрес перенаправляется в каталог.
 */
import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthPage } from './pages/AuthPage';
import { ChatPage } from './pages/ChatPage';
import { MyResponsesPage } from './pages/MyResponsesPage';
import { MyTripsPage } from './pages/MyTripsPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { ProfilePage } from './pages/ProfilePage';
import { TripDetailsPage } from './pages/TripDetailsPage';
import { TripFormPage } from './pages/TripFormPage';
import { TripResponsesPage } from './pages/TripResponsesPage';
import { TripsPage } from './pages/TripsPage';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/auth" element={<AuthPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/trips" element={<TripsPage />} />
          <Route path="/trips/new" element={<TripFormPage />} />
          <Route path="/trips/:tripId" element={<TripDetailsPage />} />
          <Route path="/trips/:tripId/edit" element={<TripFormPage />} />
          <Route path="/my-trips" element={<MyTripsPage />} />
          <Route path="/my-trips/:tripId/responses" element={<TripResponsesPage />} />
          <Route path="/my-responses" element={<MyResponsesPage />} />
          <Route path="/chats/:chatId" element={<ChatPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Route>
        <Route path="*" element={<Navigate to="/trips" replace />} />
      </Route>
    </Routes>
  );
}
