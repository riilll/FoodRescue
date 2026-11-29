import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api/client'
import { useAuth } from '../context/AuthContext'
import Countdown from './Countdown'

function pesanError(err) {
  const status = err.response?.status
  const code = err.response?.data?.code
  if (!err.response) return 'Tidak bisa terhubung ke server.'
  if (status === 409 && code === 'ORA-20006') return 'Stok habis, kamu kalah cepat!'
  if (status === 400 && code === 'ORA-20014') return 'Saldo tidak cukup. Isi saldo dulu.'
  return err.response.data?.message || 'Terjadi kesalahan. Coba lagi.'
}

function ItemCard({ item, onNotif, onSelesai }) {
  const [loading, setLoading] = useState(false)
  const { user } = useAuth()
  const navigate = useNavigate()

  async function handleBeli() {
    if (!user) return navigate('/login')
    if (user.role !== 'mahasiswa') return onNotif('Hanya akun mahasiswa yang bisa membeli.', 'error')
    setLoading(true)
    try {
      const res = await api.post('/orders', { id_sesi: item.id_sesi, jumlah: 1 })
      onNotif(res.data.message, 'sukses')
      onSelesai()
    } catch (err) {
      onNotif(pesanError(err), 'error')
      onSelesai()
    } finally {
      setLoading(false)
    }
  }

  const habis = item.stok_tersedia <= 0
  const tipis = item.stok_tersedia <= 2

  return (
    <div className="group bg-white rounded-2xl shadow-md shadow-emerald-900/10 hover:shadow-xl hover:shadow-emerald-900/20 hover:-translate-y-1 transition overflow-hidden border border-emerald-100">
      <div className="relative h-28 bg-gradient-to-br from-green-400 to-emerald-600 flex items-center justify-center text-5xl">
        🍞
        <span className={`absolute top-3 right-3 text-xs font-bold rounded-full px-3 py-1 ${tipis ? 'bg-red-500 text-white animate-pulse' : 'bg-white text-green-700'}`}>
          {habis ? 'Habis' : `Sisa ${item.stok_tersedia}`}
        </span>
      </div>
      <div className="p-5 flex flex-col gap-2">
        <h2 className="text-lg font-bold text-gray-900">{item.nama_produk}</h2>
        <p className="text-sm text-gray-600">🏪 {item.nama_mitra}</p>
        <p className="text-xs text-gray-400">📍 {item.alamat}</p>
        <div className="flex items-end justify-between mt-1">
          <p className="text-2xl font-extrabold text-green-600">
            Rp {Number(item.harga_flash).toLocaleString('id-ID')}
          </p>
          <span className="flex items-center gap-1 text-xs bg-orange-50 text-orange-600 rounded-full px-3 py-1">
            ⏱ <Countdown selesai={item.selesai_pada} />
          </span>
        </div>
        <button
          onClick={handleBeli}
          disabled={loading || habis}
          className="mt-2 bg-green-600 text-white font-semibold rounded-xl py-2.5 hover:bg-green-700 active:scale-95 transition disabled:bg-gray-300 disabled:cursor-not-allowed"
        >
          {habis ? 'Habis' : loading ? 'Memproses...' : 'Beli Sekarang'}
        </button>
      </div>
    </div>
  )
}

export default ItemCard