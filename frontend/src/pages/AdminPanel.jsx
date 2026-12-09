
import { useEffect, useMemo, useState } from 'react'
import { Navigate } from 'react-router-dom'
import {
  ShieldCheck, Users, Building2, Clock3,
  CheckCircle2, XCircle, RefreshCw, Search
} from 'lucide-react'
import { useAuth } from '../useAuth'
import AdminListingModeration from './AdminListingModeration'
import './AdminPanel.css'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export default function AdminPanel() {
  const { user, loading, sessionError, refreshSession, request } = useAuth()
  const adminId = user?.role === 'ADMIN' ? user.id : null

  const [usersData, setUsersData] = useState(null)
  const [listingStats, setListingStats] = useState(null)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('ALL')

  useEffect(() => {
    if (!adminId) return

    let active = true
    const controller = new AbortController()

    async function loadDashboard() {
      setError('')
      setUsersData(null)
      setListingStats(null)

      try {
        const [usersResult, statsResponse] = await Promise.all([
          request('/admin/users', { signal: controller.signal }),
          fetch(`${API_URL}/api/admin/listings/stats`, {
            credentials: 'include',
            signal: controller.signal
          })
        ])

        if (!statsResponse.ok) {
          throw new Error('İlan istatistikleri yüklenemedi.')
        }

        const statsResult = await statsResponse.json()

        if (active) {
          setUsersData(usersResult.users ?? [])
          setListingStats(statsResult.stats)
        }
      } catch (err) {
        if (active && err.name !== 'AbortError') {
          setError(err.message || 'Veriler yüklenemedi.')
        }
      }
    }

    loadDashboard()

    return () => {
      active = false
      controller.abort()
    }
  }, [adminId, request, refreshKey])

  const filteredUsers = useMemo(() => {
    const keyword = search.trim().toLocaleLowerCase('tr-TR')

    return (usersData ?? []).filter((item) => {
      const name = (item.name ?? '').toLocaleLowerCase('tr-TR')
      const email = (item.email ?? '').toLocaleLowerCase('tr-TR')

      return (
        (name.includes(keyword) || email.includes(keyword)) &&
        (roleFilter === 'ALL' || item.role === roleFilter)
      )
    })
  }, [usersData, search, roleFilter])

  if (loading) {
    return <main className="container">Yetki kontrol ediliyor...</main>
  }

  if (sessionError) {
    return (
      <main className="container">
        <p role="alert">{sessionError}</p>
        <button onClick={refreshSession}>Tekrar dene</button>
      </main>
    )
  }

  if (!user) return <Navigate to="/giris" replace />

  if (user.role !== 'ADMIN') {
    return (
      <main className="container">
        <h1>403 - Yetkisiz erişim</h1>
        <p>Bu sayfayı görüntülemek için yönetici yetkisi gerekiyor.</p>
      </main>
    )
  }

  const userCount = usersData?.length
  const adminCount = usersData?.filter((u) => u.role === 'ADMIN').length
  const normalCount = usersData?.filter((u) => u.role === 'USER').length

  const cards = [
    { title: 'Toplam Kullanıcı', value: userCount, icon: Users },
    { title: 'Yöneticiler', value: adminCount, icon: ShieldCheck },
    { title: 'Normal Kullanıcı', value: normalCount, icon: Users },
    { title: 'Toplam İlan', value: listingStats?.total, icon: Building2 },
    { title: 'Onay Bekleyen', value: listingStats?.pending, icon: Clock3 },
    { title: 'Onaylanan', value: listingStats?.approved, icon: CheckCircle2 },
    { title: 'Reddedilen', value: listingStats?.rejected, icon: XCircle }
  ]

  return (
    <main className="container admin-panel">
      <div className="admin-dashboard-header">
        <div>
          <h1><ShieldCheck size={26} /> Yönetici Paneli</h1>
          <p className="admin-welcome">
            Hoş geldiniz, {user.name}. Platformun güncel durumunu buradan yönetebilirsiniz.
          </p>
        </div>

        <button
          className="admin-refresh"
          type="button"
          onClick={() => setRefreshKey((k) => k + 1)}
        >
          <RefreshCw size={17} /> Verileri Yenile
        </button>
      </div>

      {error && (
        <p className="admin-error" role="alert">
          {error}
        </p>
      )}

      <section aria-label="Platform istatistikleri">
        <h2>Platform Özeti</h2>

        <div className="admin-stats admin-stats-v2">
          {cards.map(({ title, value, icon: Icon }) => (
            <div className="admin-stat-card" key={title}>
              <div className="admin-stat-heading">
                <span>{title}</span>
                <Icon size={20} />
              </div>
              <strong>{value ?? '—'}</strong>
            </div>
          ))}
        </div>
      </section>

      <section className="admin-card">
        <div className="admin-section-header">
          <h2><Users size={22} /> Kullanıcı Yönetimi</h2>
          <span>{filteredUsers.length} kullanıcı</span>
        </div>

        <div className="admin-filters">
          <div className="admin-search-wrap">
            <Search size={17} />
            <input
              type="search"
              placeholder="Ad veya e-posta ile ara..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Kullanıcı ara"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            aria-label="Role göre filtrele"
          >
            <option value="ALL">Tüm Roller</option>
            <option value="ADMIN">Yöneticiler</option>
            <option value="USER">Kullanıcılar</option>
          </select>
        </div>

        {!usersData && !error && <p>Kullanıcılar yükleniyor...</p>}

        {usersData && (
          <div className="admin-table-scroll">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Ad Soyad</th>
                  <th>E-posta</th>
                  <th>Rol</th>
                  <th>Kayıt Tarihi</th>
                </tr>
              </thead>

              <tbody>
                {filteredUsers.map((item) => (
                  <tr key={item.id}>
                    <td>{item.name}</td>
                    <td>{item.email}</td>
                    <td>
                      <span className="admin-role">
                        {item.role === 'ADMIN' ? 'Yönetici' : 'Kullanıcı'}
                      </span>
                    </td>
                    <td>
                      {item.createdAt
                        ? new Date(item.createdAt).toLocaleDateString('tr-TR')
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {filteredUsers.length === 0 && (
              <p>Arama kriterlerine uygun kullanıcı bulunamadı.</p>
            )}
          </div>
        )}
      </section>

      <AdminListingModeration key={refreshKey} />
    </main>
  )
}
