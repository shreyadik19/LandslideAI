import { Route, Routes } from 'react-router-dom'

import Footer from './components/Footer'
import Navbar from './components/Navbar'
import ProtectedRoute from './auth/ProtectedRoute'
import Alerts from './pages/Alerts'
import Dashboard from './pages/Dashboard'
import Login from './pages/Login'
import MapPage from './pages/MapPage'
import NotFound from './pages/NotFound'
import Register from './pages/Register'
import Reports from './pages/Reports'
import RiskPrediction from './pages/RiskPrediction'
import Weather from './pages/Weather'

export default function App() {
  return (
    <>
      <Navbar />
      <div className="container main-content">
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/predict" element={<RiskPrediction />} />
            <Route path="/map" element={<MapPage />} />
            <Route path="/weather" element={<Weather />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/alerts" element={<Alerts />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>
      <Footer />
    </>
  )
}
