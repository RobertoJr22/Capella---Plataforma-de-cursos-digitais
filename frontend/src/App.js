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
import Portfolio from './pages/Portfolio';
import ProjectDetail from './pages/ProjectDetail';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';
import NotFound from './pages/NotFound';
import Help from './pages/Help';
import Legal from './pages/Legal';
import PanelLayout from './components/PanelLayout';
import ManageCourses from './pages/panel/ManageCourses';
import CourseEditor from './pages/panel/CourseEditor';
import QuestionsInbox from './pages/panel/QuestionsInbox';
import Dashboard from './pages/admin/Dashboard';
import AdminOrders, { AdminOrderDetail } from './pages/admin/AdminOrders';
import Users from './pages/admin/Users';
import ContactMessages, { ContactMessageDetail } from './pages/admin/ContactMessages';
import PortfolioAdmin from './pages/admin/PortfolioAdmin';
import ProjectEditor from './pages/admin/ProjectEditor';
import Checkout from './pages/student/Checkout';
import Orders from './pages/student/Orders';
import OrderDetail from './pages/student/OrderDetail';
import MyCourses from './pages/student/MyCourses';
import Learn from './pages/student/Learn';
import Notifications from './pages/student/Notifications';
import Profile from './pages/student/Profile';
import ErrorBoundary from './components/ErrorBoundary';

export default function App() {
  return (
    <ErrorBoundary full>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<Layout />}>
              {/* Site público */}
              <Route index element={<Home />} />
              <Route path="services" element={<Services />} />
              <Route path="portfolio" element={<Portfolio />} />
              <Route path="portfolio/:slug" element={<ProjectDetail />} />
              <Route path="about" element={<About />} />
              <Route path="contact" element={<Contact />} />
              <Route path="help" element={<Help />} />
              <Route path="terms" element={<Legal />} />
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
              {/* Painéis */}
              <Route element={<ProtectedRoute roles={['instructor', 'admin']} />}>
                <Route path="instructor" element={<PanelLayout />}>
                  <Route index element={<ManageCourses />} />
                  <Route path="courses/:id/:tab?" element={<CourseEditor />} />
                  <Route path="questions" element={<QuestionsInbox />} />
                </Route>
              </Route>
              <Route element={<ProtectedRoute roles={['admin']} />}>
                <Route path="admin" element={<PanelLayout />}>
                  <Route index element={<Dashboard />} />
                  <Route path="orders" element={<AdminOrders />} />
                  <Route path="orders/:id" element={<AdminOrderDetail />} />
                  <Route path="courses" element={<ManageCourses />} />
                  <Route path="courses/:id/:tab?" element={<CourseEditor />} />
                  <Route path="questions" element={<QuestionsInbox />} />
                  <Route path="users" element={<Users />} />
                  <Route path="contacts" element={<ContactMessages />} />
                  <Route path="contacts/:id" element={<ContactMessageDetail />} />
                  <Route path="portfolio" element={<PortfolioAdmin />} />
                  <Route path="portfolio/:id" element={<ProjectEditor />} />
                </Route>
              </Route>

              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}
