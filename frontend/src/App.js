import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Layout from './components/Layout';
import ProtectedRoute, { GuestRoute } from './components/ProtectedRoute';
import Home from './pages/Home';
import Services from './pages/Services';
import About from './pages/About';
import Contact from './pages/Contact';
import Courses from './pages/Courses';
import CourseDetail from './pages/CourseDetail';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';
import NotFound, { ComingSoon } from './pages/NotFound';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            {/* Site público */}
            <Route index element={<Home />} />
            <Route path="services" element={<Services />} />
            <Route path="about" element={<About />} />
            <Route path="contact" element={<Contact />} />
            <Route path="courses" element={<Courses />} />
            <Route path="courses/:slug" element={<CourseDetail />} />
            <Route path="reset-password" element={<ResetPassword />} />

            {/* Só visitantes */}
            <Route element={<GuestRoute />}>
              <Route path="login" element={<Login />} />
              <Route path="register" element={<Register />} />
              <Route path="forgot-password" element={<ForgotPassword />} />
            </Route>

            {/* Área autenticada (próxima etapa) */}
            <Route element={<ProtectedRoute />}>
              <Route path="my-courses" element={<ComingSoon title="Os meus cursos" />} />
              <Route path="learn/:slug/*" element={<ComingSoon title="Sala de aula" />} />
              <Route path="checkout/:slug" element={<ComingSoon title="Finalizar compra" />} />
              <Route path="orders/*" element={<ComingSoon title="Encomendas" />} />
              <Route path="profile" element={<ComingSoon title="O meu perfil" />} />
              <Route path="notifications" element={<ComingSoon title="Notificações" />} />
            </Route>
            <Route element={<ProtectedRoute roles={['instructor', 'admin']} />}>
              <Route path="instructor/*" element={<ComingSoon title="Painel do instrutor" />} />
            </Route>
            <Route element={<ProtectedRoute roles={['admin']} />}>
              <Route path="admin/*" element={<ComingSoon title="Painel de administração" />} />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
