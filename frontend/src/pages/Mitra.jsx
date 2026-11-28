import { useCallback, useEffect, useState } from 'react'
import api from '../api/client'
import { useAuth } from '../context/AuthContext'
import Toast from '../components/Toast'

function pesanError(err) {
  if (!err.response) return 'Tidak bisa terhubung ke server.'
  return err.response.data?.message || 'Terjadi kesalahan. Coba lagi.'
}

const formAwal = { nama_produk: '', deskripsi: '', harga_flash: '', stok_awal: '', durasi_jam: 2 }

function fmtWaktu(iso) {
  return new Date(iso).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' })
}

function Mitra() {
  const { user } = useAuth()
  const [produk, setProduk] = useState([])
  const [pesanan, setPesanan] = useState([])
  const [form, setForm] = useState(formAwal)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [sibuk, setSibuk] = useState(false)
  const [notif, setNotif] = useState({ pesan: '', tipe: 'sukses' })

  function tampilNotif(pesan, tipe) {
    setNotif({ pesan, tipe })
    setTimeout(() => setNotif({ pesan: '', tipe }), 4000)
  }

  const muat = useCallback(async () => {
    try {
      const [p, o] = await Promise.all([
        api.get('/mitra/products'),
        api.get('/mitra/orders'),
      ])
      setProduk(p.data.data)
      setPesanan(o.data.data)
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

  function ubah(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function tambah(e) {
    e.preventDefault()
    setSibuk(true)
    try {
      await api.post('/mitra/products', {
        nama_produk: form.nama_produk,
        deskripsi: form.deskripsi,
        harga_flash: Number(form.harga_flash),
        stok_awal: Number(form.stok_awal),
        durasi_jam: Number(form.durasi_jam),
      })
      tampilNotif('Produk dan sesi flash sale berhasil dibuat.', 'sukses')
      setForm(formAwal)
      await muat()
    } catch (err) {
      tampilNotif(pesanError(err), 'error')
    } finally {
      setSibuk(false)
    }
  }

  if (user?.role !== 'mitra') {
    return <div className="max-w-5xl mx-auto p-6"><p>Halaman ini hanya untuk akun mitra.</p></div>
  }

  const input = 'border rounded-lg px-3 py-2'

  return (
    <div className="max-w-5xl mx-auto p-6 grid gap-6 lg:grid-cols-2">
      <div className="lg:col-span-2">
        <h1 className="text-2xl font-bold">Dashboard Mitra</h1>
        {loading && <p>Memuat...</p>}
        {error && <p className="text-red-600">{error}</p>}
      </div>

      <form onSubmit={tambah} className="bg-white rounded-xl shadow p-5 flex flex-col gap-3">
        <h2 className="font-bold">Tambah Produk + Flash Sale</h2>
        <input name="nama_produk" placeholder="Nama produk" value={form.nama_produk} onChange={ubah} required className={input} />
        <input name="deskripsi" placeholder="Deskripsi" value={form.deskripsi} onChange={ubah} className={input} />
        <input name="harga_flash" type="number" min="1" placeholder="Harga flash (Rp)" value={form.harga_flash} onChange={ubah} required className={input} />
        <input name="stok_awal" type="number" min="1" placeholder="Stok" value={form.stok_awal} onChange={ubah} required className={input} />
        <label className="text-sm">Durasi (jam)
          <input name="durasi_jam" type="number" min="1" max="24" value={form.durasi_jam} onChange={ubah} required className={input + ' w-full mt-1'} />
        </label>
        <button disabled={sibuk} className="bg-green-600 text-white rounded-lg py-2 hover:bg-green-700 disabled:opacity-50">
          {sibuk ? 'Memproses...' : 'Buat Flash Sale'}
        </button>
      </form>

      <div className="bg-white rounded-xl shadow p-5">
        <h2 className="font-bold mb-3">Produk & Sesi Saya</h2>
        {produk.length === 0 && <p className="text-gray-500 text-sm">Belum ada produk.</p>}
        <div className="flex flex-col gap-3">
          {produk.map((p) => (
            <div key={p.id_produk} className="border rounded-lg p-3">
              <p className="font-semibold">{p.nama_produk}</p>
              {p.sesi_flashsale.map((s) => (
                <p key={s.id_sesi} className="text-sm text-gray-600">
                  Rp {Number(s.harga_flash).toLocaleString('id-ID')} · stok {s.stok_tersedia}/{s.stok_awal} · sampai {fmtWaktu(s.selesai_pada)}
                </p>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow p-5 lg:col-span-2">
        <h2 className="font-bold mb-3">Pesanan Masuk</h2>
        {pesanan.length === 0 && <p className="text-gray-500 text-sm">Belum ada pesanan.</p>}
        <div className="flex flex-col gap-2">
          {pesanan.map((o) => (
            <div key={o.id_pesanan} className="border rounded-lg p-3 text-sm flex justify-between">
              <span>{o.nama_produk} · {o.jumlah}x · {o.pembeli?.nama}</span>
              <span className="font-semibold">{o.status}</span>
            </div>
          ))}
        </div>
      </div>

      <Toast pesan={notif.pesan} tipe={notif.tipe} onTutup={() => setNotif({ pesan: '', tipe: notif.tipe })} />
    </div>
  )
}

export default Mitra