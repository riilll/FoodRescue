import { Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar'
import Katalog from './pages/Katalog'
import Login from './pages/Login'
import Register from './pages/Register'
import Pesanan from './pages/Pesanan'
import Mitra from './pages/Mitra'

function App() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <Routes>
        <Route path="/" element={<Katalog />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/pesanan" element={<Pesanan />} />
        <Route path="/mitra" element={<Mitra />} />
      </Routes>
    </div>
  )
}

export default App