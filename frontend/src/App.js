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
import Checkout from './pages/student/Checkout';
import Orders from './pages/student/Orders';
import OrderDetail from './pages/student/OrderDetail';
import MyCourses from './pages/student/MyCourses';
import Learn from './pages/student/Learn';
import Notifications from './pages/student/Notifications';
import Profile from './pages/student/Profile';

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

            {/* Área autenticada */}
            <Route element={<ProtectedRoute />}>
              <Route path="learn/:slug" element={<Learn />} />
              <Route path="learn/:slug/lessons/:lessonId" element={<Learn />} />
              <Route path="orders" element={<Orders />} />
              <Route path="orders/:id" element={<OrderDetail />} />
              <Route path="profile" element={<Profile />} />
              <Route path="notifications" element={<Notifications />} />
            </Route>
            <Route element={<ProtectedRoute roles={['student']} />}>
              <Route path="my-courses" element={<MyCourses />} />
              <Route path="checkout/:slug" element={<Checkout />} />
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
