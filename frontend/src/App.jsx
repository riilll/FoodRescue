import { Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar'
import ProtectedRoute from './components/ProtectedRoute'
import Katalog from './pages/Katalog'
import Login from './pages/Login'
import Register from './pages/Register'
import Pesanan from './pages/Pesanan'
import Mitra from './pages/Mitra'

function App() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 to-white">
      <Navbar />
      <Routes>
        <Route path="/" element={<Katalog />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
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