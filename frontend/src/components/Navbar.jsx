import logo from '../assets/logo.png'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/login')
  }

  const link = 'text-sm font-medium text-green-50 hover:text-white transition'
  const tombol = 'rounded-full px-4 py-1.5 text-sm font-semibold transition'
  const tombolPutih = `${tombol} bg-white text-green-700 hover:bg-green-50`
  const tombolOutline = `${tombol} border border-white/60 text-white hover:bg-white/10`

  return (
    <nav className="sticky top-0 z-40 bg-green-600 shadow-lg shadow-green-950/30">
      <div className="max-w-6xl mx-auto px-6 py-3 flex items-center justify-between">
        <Link to={user?.role === 'mitra' ? '/mitra' : '/'} className="flex items-center">
           <img src={logo} alt="FoodRescue" className="h-12 w-auto drop-shadow-md" />
        </Link>
        <div className="flex items-center gap-5">
          {!user && (
            <>
              <Link to="/" className={link}>Katalog</Link>
              <Link to="/login" className={link}>Login</Link>
              <Link to="/register" className={tombolPutih}>Daftar</Link>
            </>
          )}
          {user?.role === 'mahasiswa' && (
            <>
              <Link to="/" className={link}>Katalog</Link>
              <Link to="/pesanan" className={link}>Pesanan Saya</Link>
              <span className="rounded-full bg-green-800/60 text-white text-sm font-semibold px-3 py-1">
                💰 Rp {Number(user.saldo || 0).toLocaleString('id-ID')}
              </span>
              <Link to="/profil" className="text-sm text-green-100 hover:text-white hidden sm:inline">👤 {user.nama}</Link>
              <button onClick={handleLogout} className={tombolOutline}>Logout</button>
            </>
          )}
          {user?.role === 'mitra' && (
            <>
              <Link to="/mitra" className={link}>Dashboard Mitra</Link>
              <Link to="/profil" className="text-sm text-green-100 hover:text-white">👤 {user.nama}</Link>
              <button onClick={handleLogout} className={tombolOutline}>Logout</button>
            </>
          )}
        </div>
      </div>
    </nav>
  )
}

export default Navbar