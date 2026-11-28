import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/client'
import { useAuth } from '../context/AuthContext'
import Countdown from '../components/Countdown'
import Toast from '../components/Toast'

function pesanError(err) {
  if (!err.response) return 'Tidak bisa terhubung ke server.'
  const { status, data } = err.response
  if (status === 400 && data?.code === 'ORA-20014') return 'Saldo tidak cukup. Isi saldo dulu.'
  if (status === 409 && data?.code === 'ORA-20013') return 'Batas bayar 10 menit sudah lewat.'
  return data?.message || 'Terjadi kesalahan. Coba lagi.'
}

const warnaStatus = {
  MENUNGGU_BAYAR: 'bg-yellow-100 text-yellow-800',
  LUNAS: 'bg-green-100 text-green-800',
  KEDALUWARSA: 'bg-red-100 text-red-800',
}

function Pesanan() {
  const { user, refreshUser } = useAuth()
  const [pesanan, setPesanan] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [nominal, setNominal] = useState(20000)
  const [sibuk, setSibuk] = useState(false)
  const [notif, setNotif] = useState({ pesan: '', tipe: 'sukses' })

  function tampilNotif(pesan, tipe) {
    setNotif({ pesan, tipe })
    setTimeout(() => setNotif({ pesan: '', tipe }), 4000)
  }

  const muat = useCallback(async () => {
    try {
      const res = await api.get('/orders/me')
      setPesanan(res.data.data)
      setError('')
    } catch (err) {
      setError(pesanError(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    muat()
    const timer = setInterval(muat, 5000)
    return () => clearInterval(timer)
  }, [muat])

  async function topup() {
    setSibuk(true)
    try {
      const res = await api.post('/auth/topup', { nominal: Number(nominal) })
      tampilNotif(res.data.message, 'sukses')
      await refreshUser()
    } catch (err) {
      tampilNotif(pesanError(err), 'error')
    } finally {
      setSibuk(false)
    }
  }

  async function bayar(id) {
    setSibuk(true)
    try {
      const res = await api.post(`/payments/${id}`)
      tampilNotif(res.data.message, 'sukses')
      await refreshUser()
      await muat()
    } catch (err) {
      tampilNotif(pesanError(err), 'error')
      await muat()
    } finally {
      setSibuk(false)
    }
  }

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto p-6">
        <p>Silakan <Link to="/login" className="text-green-600 font-semibold">login</Link> dulu.</p>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-4">Pesanan Saya</h1>

      <div className="bg-white rounded-xl shadow p-4 mb-6 flex items-center gap-3">
        <span className="text-sm">Saldo: <b>Rp {Number(user.saldo || 0).toLocaleString('id-ID')}</b></span>
        <input
          type="number"
          min="1000"
          value={nominal}
          onChange={(e) => setNominal(e.target.value)}
          className="border rounded-lg px-3 py-1 w-32"
        />
        <button
          onClick={topup}
          disabled={sibuk}
          className="bg-green-600 text-white rounded-lg px-4 py-1 hover:bg-green-700 disabled:opacity-50"
        >
          Isi Saldo
        </button>
      </div>

      {loading && <p>Memuat...</p>}
      {error && <p className="text-red-600">{error}</p>}
      {!loading && !error && pesanan.length === 0 && (
        <p className="text-gray-500">Belum ada pesanan.</p>
      )}

      <div className="flex flex-col gap-3">
        {pesanan.map((p) => (
          <div key={p.id_pesanan} className="bg-white rounded-xl shadow p-4 flex items-center justify-between gap-4">
            <div>
              <p className="font-bold">{p.nama_produk}</p>
              <p className="text-sm text-gray-600">
                {p.jumlah} x Rp {Number(p.harga_satuan_pesan).toLocaleString('id-ID')} = Rp {Number(p.total_harga).toLocaleString('id-ID')}
              </p>
              <span className={`inline-block mt-1 text-xs font-semibold rounded px-2 py-0.5 ${warnaStatus[p.status] || ''}`}>
                {p.status}
              </span>
            </div>
            {p.status === 'MENUNGGU_BAYAR' && (
              <div className="text-right">
                <p className="text-xs text-gray-500">Sisa waktu bayar</p>
                <Countdown selesai={p.batas_bayar} />
                <button
                  onClick={() => bayar(p.id_pesanan)}
                  disabled={sibuk}
                  className="block mt-2 bg-green-600 text-white rounded-lg px-4 py-1 hover:bg-green-700 disabled:opacity-50"
                >
                  Bayar
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      <Toast pesan={notif.pesan} tipe={notif.tipe} onTutup={() => setNotif({ pesan: '', tipe: notif.tipe })} />
    </div>
  )
}

export default Pesanan