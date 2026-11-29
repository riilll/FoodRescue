import { useEffect, useState } from 'react'
import api from '../api/client'
import { useAuth } from '../context/AuthContext'
import Toast from '../components/Toast'

function Profil() {
  const { user, refreshUser } = useAuth()
  const [nominal, setNominal] = useState(20000)
  const [sibuk, setSibuk] = useState(false)
  const [ringkas, setRingkas] = useState({ total: 0, lunas: 0, menunggu: 0 })
  const [notif, setNotif] = useState({ pesan: '', tipe: 'sukses' })

  function tampilNotif(pesan, tipe) {
    setNotif({ pesan, tipe })
    setTimeout(() => setNotif({ pesan: '', tipe }), 4000)
  }

  useEffect(() => {
    refreshUser()
    if (user?.role === 'mahasiswa') {
      api.get('/orders/me').then((res) => {
        const data = res.data.data
        setRingkas({
          total: data.length,
          lunas: data.filter((p) => p.status === 'LUNAS').length,
          menunggu: data.filter((p) => p.status === 'MENUNGGU_BAYAR').length,
        })
      }).catch(() => {})
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function topup() {
    setSibuk(true)
    try {
      const res = await api.post('/auth/topup', { nominal: Number(nominal) })
      tampilNotif(res.data.message, 'sukses')
      await refreshUser()
    } catch (err) {
      tampilNotif(err.response?.data?.message || 'Gagal mengisi saldo.', 'error')
    } finally {
      setSibuk(false)
    }
  }

  if (!user) return null

  const inisial = (user.nama || '?').charAt(0).toUpperCase()
  const baris = 'flex justify-between py-2 border-b border-gray-100 text-sm'

  return (
    <div className="max-w-3xl mx-auto p-6 grid gap-6">
      <div className="rounded-3xl bg-gradient-to-r from-green-600 to-emerald-500 text-white p-6 shadow-lg flex items-center gap-5">
        <div className="w-16 h-16 rounded-full bg-white text-green-700 text-3xl font-extrabold flex items-center justify-center">
          {inisial}
        </div>
        <div>
          <h1 className="text-2xl font-extrabold">{user.nama}</h1>
          <span className="inline-block mt-1 text-xs font-semibold bg-white/20 rounded-full px-3 py-1 capitalize">
            {user.role}
          </span>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-md shadow-emerald-900/10 border border-emerald-100 p-5">
        <h2 className="font-bold mb-2">Data Akun</h2>
        <div className={baris}><span className="text-gray-500">Email</span><span>{user.email}</span></div>
        <div className={baris}><span className="text-gray-500">No HP</span><span>{user.no_hp}</span></div>
        <div className={baris}><span className="text-gray-500">Peran</span><span className="capitalize">{user.role}</span></div>
        {user.role === 'mitra' && user.mitra && (
          <>
            <div className={baris}><span className="text-gray-500">Restoran</span><span>{user.mitra.nama_mitra}</span></div>
            <div className={baris}><span className="text-gray-500">Alamat</span><span>{user.mitra.alamat}</span></div>
            <div className={baris}><span className="text-gray-500">Jam tutup</span><span>{user.mitra.jam_tutup}</span></div>
          </>
        )}
      </div>

      {user.role === 'mahasiswa' && (
        <>
          <div className="bg-white rounded-2xl shadow-md shadow-emerald-900/10 border border-emerald-100 p-5">
            <h2 className="font-bold mb-3">Saldo</h2>
            <p className="text-3xl font-extrabold text-green-600 mb-4">
              Rp {Number(user.saldo || 0).toLocaleString('id-ID')}
            </p>
            <div className="flex gap-3">
              <input
                type="number"
                min="1000"
                value={nominal}
                onChange={(e) => setNominal(e.target.value)}
                className="border rounded-lg px-3 py-2 w-40"
              />
              <button
                onClick={topup}
                disabled={sibuk}
                className="bg-green-600 text-white font-semibold rounded-lg px-5 py-2 hover:bg-green-700 disabled:opacity-50"
              >
                {sibuk ? 'Memproses...' : 'Isi Saldo'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 text-center">
            {[
              ['Total pesanan', ringkas.total],
              ['Lunas', ringkas.lunas],
              ['Menunggu bayar', ringkas.menunggu],
            ].map(([label, nilai]) => (
              <div key={label} className="bg-white rounded-2xl shadow-md shadow-emerald-900/10 border border-emerald-100 p-4">
                <p className="text-3xl font-extrabold text-green-600">{nilai}</p>
                <p className="text-xs text-gray-500 mt-1">{label}</p>
              </div>
            ))}
          </div>
        </>
      )}

      <Toast pesan={notif.pesan} tipe={notif.tipe} onTutup={() => setNotif({ pesan: '', tipe: notif.tipe })} />
    </div>
  )
}

export default Profil