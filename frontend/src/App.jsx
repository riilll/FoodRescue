import { Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar'
import ProtectedRoute from './components/ProtectedRoute'
import Katalog from './pages/Katalog'
import Login from './pages/Login'
import Register from './pages/Register'
import Pesanan from './pages/Pesanan'
import Mitra from './pages/Mitra'
import Profil from './pages/Profil'

function App() {
  return (
    <div className="min-h-screen text-gray-800">
      <Navbar />
      <Routes>
        <Route path="/" element={<Katalog />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/profil" element={<ProtectedRoute><Profil /></ProtectedRoute>} />
        <Route
          path="/pesanan"
          element={<ProtectedRoute role="mahasiswa"><Pesanan /></ProtectedRoute>}
        />
        <Route
          path="/mitra"
          element={<ProtectedRoute role="mitra"><Mitra /></ProtectedRoute>}
        />
      </Routes>
    </div>
  )
}

export default App