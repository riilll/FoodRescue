import { useCallback, useEffect, useState } from 'react'
import api from '../api/client'
import ItemCard from '../components/ItemCard'
import Toast from '../components/Toast'

const PAKAI_MOCK = false // ganti ke false kalau backend sudah jalan

function buatMock() {
  const nanti = (jam) => new Date(Date.now() + jam * 3600000).toISOString()
  return [
    { id_sesi: 1, nama_produk: 'Croissant Butter Malam', nama_mitra: 'Warung Senja Kopi', alamat: 'Jl. Teuku Nyak Arief', harga_flash: 8000, stok_tersedia: 5, selesai_pada: nanti(2) },
    { id_sesi: 2, nama_produk: 'Nasi Ayam Geprek', nama_mitra: 'Dapur Kampus', alamat: 'Jl. Tgk Chik Pante Kulu', harga_flash: 10000, stok_tersedia: 2, selesai_pada: nanti(1) },
    { id_sesi: 3, nama_produk: 'Roti Sobek Cokelat', nama_mitra: 'Bakery Darussalam', alamat: 'Darussalam', harga_flash: 6000, stok_tersedia: 8, selesai_pada: nanti(3) },
  ]
}

function Katalog() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notif, setNotif] = useState({ pesan: '', tipe: 'sukses' })

  const muat = useCallback(async () => {
    try {
      if (PAKAI_MOCK) {
        setItems((lama) => (lama.length ? lama : buatMock()))
      } else {
        const res = await api.get('/flash-sales')
        setItems(res.data.data)
      }
      setError('')
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal memuat katalog. Coba lagi.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    muat()
    const timer = setInterval(muat, 5000)
    return () => clearInterval(timer)
  }, [muat])

  function tampilNotif(pesan, tipe) {
    setNotif({ pesan, tipe })
    setTimeout(() => setNotif({ pesan: '', tipe }), 4000)
  }

  return (
    <div className="max-w-6xl mx-auto p-6">
<div className="rounded-3xl bg-gradient-to-r from-green-600 to-emerald-500 text-white p-8 mb-8 shadow-lg">
  <h1 className="text-3xl font-extrabold">Selamatkan makanan, hemat uangmu 🌱</h1>
  <p className="mt-2 text-green-50">
    Sisa makanan layak konsumsi dari kafe dan restoran sekitar kampus, diskon besar, stok terbatas. Siapa cepat dia dapat!
  </p>
</div>
      {loading && <p>Memuat...</p>}
      {error && <p className="text-red-600">{error}</p>}
      {!loading && !error && items.length === 0 && (
        <p className="text-gray-500">Belum ada flash sale aktif saat ini.</p>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <ItemCard key={item.id_sesi} item={item} onNotif={tampilNotif} onSelesai={muat} />
        ))}
      </div>
      <Toast pesan={notif.pesan} tipe={notif.tipe} onTutup={() => setNotif({ pesan: '', tipe: notif.tipe })} />
    </div>
  )
}

export default Katalog