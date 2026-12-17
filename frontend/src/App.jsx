import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  getApiBase,
  getBookings,
  getCategories,
  getErrorMessage,
  getRentals,
  getVehicles,
  request,
} from './api.js';

function Icon({ name, size = 20 }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  };
  const paths = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
    car: <><path d="m5 11 1.5-4.5A2 2 0 0 1 8.4 5h7.2a2 2 0 0 1 1.9 1.5L19 11" /><path d="M3 11h18v7H3z" /><path d="M6 18v2m12-2v2M6 14h.01M18 14h.01" /></>,
    tag: <><path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z" /><circle cx="7.5" cy="7.5" r="1" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.8 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.8-1l-1.7.7-1.4-2.4L7.1 15a8 8 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.8-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.8 1l1.7-.7 1.4 2.4-1.4 1.1a8 8 0 0 1-.1 2Z" /></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4 4" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    arrow: <><path d="M7 17 17 7M7 7h10v10" /></>,
    pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    dots: <><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></>,
    logout: <><path d="M10 17l5-5-5-5M15 12H3" /><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" /></>,
    edit: <><path d="m15 5 4 4M4 20l4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16l-1 4Z" /></>,
    trash: <><path d="M4 7h16M10 11v6m4-6v6M5 7l1 14h12l1-14M9 7V4h6v3" /></>,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
    key: <><circle cx="8" cy="15" r="4" /><path d="m11 12 8-8 2 2-2 2 2 2-3 3-2-2-2 2" /></>,
    refresh: <><path d="M20 7v5h-5M4 17v-5h5" /><path d="M5.6 9a7 7 0 0 1 11.6-2L20 12M4 12l2.8 5a7 7 0 0 0 11.6-2" /></>,
    check: <><path d="m5 12 4 4L19 6" /></>,
    carFront: <><path d="m5 11 1.5-4.5A2 2 0 0 1 8.4 5h7.2a2 2 0 0 1 1.9 1.5L19 11" /><path d="M3 11h18v8H3z" /><path d="M7 15h.01M17 15h.01M8 19v2m8-2v2" /></>,
  };

  return <svg {...common}>{paths[name] || paths.grid}</svg>;
}

function formatDate(value) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value));
}

function rentalName(rental) {
  return rental?.namaRental || rental?.rentalmobil || 'Rental tanpa nama';
}

function categoryName(category) {
  return category?.nama || category?.kode || 'Kategori';
}

function formatCurrency(value) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value || 0);
}

function todayInputDate() {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
}

function App() {
  const [activePage, setActivePage] = useState('dashboard');
  const [rentals, setRentals] = useState([]);
  const [categories, setCategories] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [token, setToken] = useState(
    () => window.localStorage.getItem('roda-access-token') || '',
  );
  const [authState, setAuthState] = useState(() => (
    window.localStorage.getItem('roda-access-token') ? 'checking' : 'anonymous'
  ));
  const [authError, setAuthError] = useState('');
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [pageError, setPageError] = useState('');
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState('');

  const refresh = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setPageError('');
    try {
      if (user?.role === 'admin') {
        const [rentalData, categoryData, bookingData, vehicleData] = await Promise.all([
          getRentals(token),
          getCategories(token),
          getBookings(token),
          getVehicles({ token }),
        ]);
        setRentals(rentalData);
        setCategories(categoryData);
        setBookings(bookingData);
        setVehicles(vehicleData);
      } else if (user?.role === 'customer') {
        const [vehicleData, bookingData] = await Promise.all([
          getVehicles({ token, from: dateFrom, to: dateTo }),
          getBookings(token, true),
        ]);
        setVehicles(vehicleData);
        setBookings(bookingData);
      }
    } catch (error) {
      if (error.status === 401) {
        signOut('Sesi berakhir. Silakan masuk kembali.');
        return;
      }
      setPageError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [token, user, dateFrom, dateTo]);

  useEffect(() => {
    if (!token) {
      setAuthState('anonymous');
      setUser(null);
      setLoading(false);
      return undefined;
    }

    let active = true;
    setAuthState('checking');
    request('/auth/me', { token })
      .then((result) => {
        if (!active) return;
        setUser(result.user);
        setActivePage(result.user.role === 'admin' ? 'dashboard' : 'catalog');
        setAuthError('');
        setAuthState('authenticated');
      })
      .catch((error) => {
        if (!active) return;
        setAuthError(getErrorMessage(error));
        if (error.status === 401) {
          window.localStorage.removeItem('roda-access-token');
          setToken('');
          setUser(null);
          setAuthState('anonymous');
        } else {
          setAuthState('error');
        }
      });

    return () => { active = false; };
  }, [token]);

  useEffect(() => {
    if (authState === 'authenticated') refresh();
  }, [authState, refresh]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(''), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  async function signIn(credentials) {
    const result = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
    window.localStorage.setItem('roda-access-token', result.token);
    window.localStorage.removeItem('roda-api-key');
    setToken(result.token);
    setUser(result.user);
    setActivePage(result.user.role === 'admin' ? 'dashboard' : 'catalog');
    setAuthError('');
    setAuthState('authenticated');
  }

  async function registerCustomer(details) {
    const result = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(details),
    });
    window.localStorage.setItem('roda-access-token', result.token);
    setToken(result.token);
    setUser(result.user);
    setActivePage('catalog');
    setAuthError('');
    setAuthState('authenticated');
  }

  function signOut(message = '') {
    window.localStorage.removeItem('roda-access-token');
    window.localStorage.removeItem('roda-api-key');
    setToken('');
    setUser(null);
    setRentals([]);
    setCategories([]);
    setVehicles([]);
    setBookings([]);
    setPageError('');
    setAuthError(message);
    setAuthState('anonymous');
    setModal(null);
    setToast('');
  }

  function retrySession() {
    setAuthState('checking');
    setAuthError('');
  }

  const filteredRentals = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('id');
    return rentals.filter((rental) => {
      const text = [
        rentalName(rental),
        rental.alamat,
        rental.rental?.nama,
        rental.rental?.kota,
        rental.kategoriId?.nama,
        rental.kategoriId?.kode,
      ].filter(Boolean).join(' ').toLocaleLowerCase('id');
      const matchesQuery = !normalizedQuery || text.includes(normalizedQuery);
      const matchesCategory = categoryFilter === 'all'
        || rental.kategoriId?._id === categoryFilter
        || rental.kategoriId === categoryFilter;
      return matchesQuery && matchesCategory;
    });
  }, [rentals, query, categoryFilter]);

  const filteredVehicles = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('id');
    return vehicles.filter((vehicle) => (
      !normalizedQuery
      || [
        vehicle.nama,
        vehicle.merek,
        vehicle.model,
        vehicle.lokasi,
        vehicle.transmisi,
        vehicle.kategoriId?.nama,
      ].filter(Boolean).join(' ').toLocaleLowerCase('id').includes(normalizedQuery)
    ));
  }, [vehicles, query]);

  async function saveRental(event) {
    event.preventDefault();
    const { record } = modal;
    const form = new FormData(event.currentTarget);
    const body = {
      namaRental: form.get('namaRental').trim(),
      alamat: form.get('alamat').trim(),
      waktuSewa: Number(form.get('waktuSewa')),
      rental: {
        nama: form.get('rentalNama').trim(),
        kota: form.get('kota').trim(),
      },
      kategoriId: form.get('kategoriId'),
    };

    try {
      await request(
        record ? `/rentalmobil/${record._id}` : '/rentalmobil',
        {
          method: record ? 'PUT' : 'POST',
          token,
          body: JSON.stringify(body),
        },
      );
      setModal(null);
      setToast(record ? 'Data rental berhasil diperbarui.' : 'Rental baru berhasil ditambahkan.');
      await refresh();
    } catch (error) {
      if (error.status === 401) {
        signOut('Sesi berakhir. Silakan masuk kembali.');
        return;
      }
      setToast(getErrorMessage(error));
    }
  }

  async function saveCategory(event) {
    event.preventDefault();
    const { record } = modal;
    const form = new FormData(event.currentTarget);
    const body = {
      kode: form.get('kode').trim().toUpperCase(),
      nama: form.get('nama').trim(),
    };

    try {
      await request(
        record ? `/kategori/${record._id}` : '/kategori',
        {
          method: record ? 'PUT' : 'POST',
          token,
          body: JSON.stringify(body),
        },
      );
      setModal(null);
      setToast(record ? 'Kategori berhasil diperbarui.' : 'Kategori baru berhasil ditambahkan.');
      await refresh();
    } catch (error) {
      if (error.status === 401) {
        signOut('Sesi berakhir. Silakan masuk kembali.');
        return;
      }
      setToast(getErrorMessage(error));
    }
  }

  async function saveVehicle(event) {
    event.preventDefault();
    const record = modal.record;
    const form = new FormData(event.currentTarget);
    const body = {
      nama: form.get('nama').trim(),
      merek: form.get('merek').trim(),
      model: form.get('model').trim(),
      hargaPerHari: Number(form.get('hargaPerHari')),
      jumlahKursi: Number(form.get('jumlahKursi')),
      transmisi: form.get('transmisi'),
      lokasi: form.get('lokasi').trim(),
      gambar: form.get('gambar').trim(),
      kategoriId: form.get('kategoriId') || null,
      deskripsi: form.get('deskripsi').trim(),
    };

    try {
      await request(
        record ? `/kendaraan/admin/${record._id}` : '/kendaraan/admin',
        {
          method: record ? 'PUT' : 'POST',
          token,
          body: JSON.stringify(body),
        },
      );
      setModal(null);
      setToast(record ? 'Data mobil berhasil diperbarui.' : 'Mobil berhasil ditambahkan.');
      await refresh();
    } catch (error) {
      if (error.status === 401) {
        signOut('Sesi berakhir. Silakan masuk kembali.');
        return;
      }
      setToast(getErrorMessage(error));
    }
  }

  async function createBooking(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const body = {
      kendaraanId: modal.vehicle._id,
      namaKonsumen: form.get('namaKonsumen').trim(),
      telepon: form.get('telepon').trim(),
      tanggalMulai: form.get('tanggalMulai'),
      tanggalSelesai: form.get('tanggalSelesai'),
      catatan: form.get('catatan').trim(),
    };

    try {
      await request('/bookings', {
        method: 'POST',
        token,
        body: JSON.stringify(body),
      });
      setModal(null);
      setActivePage('myBookings');
      setToast('Booking terkirim. Tunggu konfirmasi dari admin rental.');
      await refresh();
    } catch (error) {
      if (error.status === 401) {
        signOut('Sesi berakhir. Silakan masuk kembali.');
        return;
      }
      setToast(getErrorMessage(error));
      if (error.status === 409) await refresh();
    }
  }

  async function cancelBooking(booking) {
    if (!window.confirm('Batalkan booking ini?')) return;
    try {
      await request(`/bookings/${booking._id}/cancel`, {
        method: 'POST',
        token,
      });
      setToast('Booking berhasil dibatalkan.');
      await refresh();
    } catch (error) {
      if (error.status === 401) {
        signOut('Sesi berakhir. Silakan masuk kembali.');
        return;
      }
      setToast(getErrorMessage(error));
    }
  }

  async function updateBookingStatus(booking, status) {
    try {
      await request(`/bookings/${booking._id}/status`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ status }),
      });
      setToast('Status booking berhasil diperbarui.');
      await refresh();
    } catch (error) {
      if (error.status === 401) {
        signOut('Sesi berakhir. Silakan masuk kembali.');
        return;
      }
      setToast(getErrorMessage(error));
    }
  }

  async function deleteRecord(type, record) {
    const label = type === 'rental'
      ? rentalName(record)
      : type === 'vehicle'
        ? record.nama
        : categoryName(record);
    if (!window.confirm(`Hapus "${label}"? Tindakan ini tidak dapat dibatalkan.`)) return;

    try {
      await request(
        type === 'rental'
          ? `/rentalmobil/${record._id}`
          : type === 'vehicle'
            ? `/kendaraan/admin/${record._id}`
            : `/kategori/${record._id}`,
        { method: 'DELETE', token },
      );
      setToast(`${type === 'rental' ? 'Rental' : type === 'vehicle' ? 'Mobil' : 'Kategori'} berhasil dihapus.`);
      await refresh();
    } catch (error) {
      if (error.status === 401) {
        signOut('Sesi berakhir. Silakan masuk kembali.');
        return;
      }
      setToast(getErrorMessage(error));
    }
  }

  const pageTitles = {
    dashboard: ['Ringkasan', 'Gambaran singkat armada dan aktivitas rental Anda.'],
    catalog: ['Pilih mobil', 'Temukan mobil yang cocok untuk perjalanan Anda.'],
    fleet: ['Inventaris mobil', 'Kelola armada, detail, dan harga sewa mobil.'],
    bookings: ['Booking masuk', 'Tinjau dan kelola permintaan booking konsumen.'],
    myBookings: ['Booking saya', 'Pantau jadwal dan status pemesanan mobil Anda.'],
    rental: ['Data rental', 'Kelola daftar rental mobil dan detail layanannya.'],
    kategori: ['Kategori', 'Atur kategori agar daftar rental lebih terorganisir.'],
  };
  const pageTitle = pageTitles[activePage];
  const navItems = user?.role === 'admin'
    ? [
      { id: 'dashboard', label: 'Ringkasan', icon: 'grid' },
      { id: 'fleet', label: 'Inventaris mobil', icon: 'car', count: vehicles.length },
      { id: 'bookings', label: 'Booking masuk', icon: 'clock', count: bookings.filter((booking) => booking.status === 'menunggu').length },
      { id: 'rental', label: 'Data rental', icon: 'pin', count: rentals.length },
      { id: 'kategori', label: 'Kategori', icon: 'tag' },
    ]
    : [
      { id: 'catalog', label: 'Katalog mobil', icon: 'car' },
      { id: 'myBookings', label: 'Booking saya', icon: 'clock', count: bookings.length },
    ];
  const isAdmin = user?.role === 'admin';

  if (authState === 'checking') {
    return <AuthLoading />;
  }

  if (authState !== 'authenticated') {
    return (
      <LoginPage
        onSubmit={signIn}
        onRegister={registerCustomer}
        error={authError}
        onRetry={authState === 'error' ? retrySession : null}
      />
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" onClick={(event) => { event.preventDefault(); setActivePage('dashboard'); }}>
          <span className="brand-mark"><Icon name="carFront" size={23} /></span>
          <span className="brand-copy"><strong>roda<span>.</span></strong><small>RENTAL MANAGEMENT</small></span>
        </a>

        <div className="nav-caption">{isAdmin ? 'ADMINISTRASI' : 'AREA KONSUMEN'}</div>
        <nav className="side-nav" aria-label="Navigasi utama">
          {navItems.map((item) => (
            <button
              className={`nav-item ${activePage === item.id ? 'active' : ''}`}
              key={item.id}
              onClick={() => setActivePage(item.id)}
            >
              <Icon name={item.icon} size={19} />
              <span>{item.label}</span>
              {item.count > 0 && <span className="nav-count">{item.count}</span>}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <span className="help-icon"><Icon name="check" size={17} /></span>
            <strong>{isAdmin ? 'Kelola armada & booking' : 'Jadwalkan lebih praktis'}</strong>
            <p>{isAdmin ? 'Pastikan ketersediaan mobil selalu diperbarui.' : 'Booking menunggu konfirmasi admin rental.'}</p>
            <button onClick={() => signOut()}>Keluar dari akun <Icon name="logout" size={14} /></button>
          </div>
          <div className="profile">
            <div className="avatar">{user?.username?.charAt(0).toUpperCase() || 'A'}</div>
            <div className="profile-copy"><strong>{user?.username || 'Admin Rental'}</strong><span>Sesi aktif</span></div>
            <button className="icon-button profile-settings" aria-label="Keluar" onClick={() => signOut()}>
              <Icon name="logout" size={18} />
            </button>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb"><span>Workspace</span><span className="breadcrumb-slash">/</span><strong>{pageTitle[0]}</strong></div>
          <div className="topbar-actions">
            <span className={`connection ${pageError ? 'offline' : ''}`}><i />{pageError ? 'Periksa koneksi' : 'API terhubung'}</span>
            <button className="icon-button refresh-button" aria-label="Muat ulang data" onClick={refresh} disabled={loading}>
              <Icon name="refresh" size={18} />
            </button>
            <button className="icon-button" aria-label="Keluar" onClick={() => signOut()}>
              <Icon name="logout" size={18} />
            </button>
            <div className="avatar top-avatar">{user?.username?.charAt(0).toUpperCase() || 'A'}</div>
          </div>
        </header>

        <div className="page-content">
          <section className="page-heading">
            <div>
              <div className="eyebrow"><span className="eyebrow-dot" /> WORKSPACE RENTAL MOBIL</div>
              <h1>{pageTitle[0]}<span className="heading-period">.</span></h1>
              <p>{pageTitle[1]}</p>
            </div>
            {activePage === 'fleet' && isAdmin && (
              <button className="button button-primary" onClick={() => setModal({ type: 'vehicle', record: null })}>
                <Icon name="plus" size={18} /> Tambah mobil
              </button>
            )}
            {activePage === 'rental' && isAdmin && (
              <button
                className="button button-primary"
                onClick={() => setModal({ type: 'rental', record: null })}
                disabled={categories.length === 0}
                title={categories.length === 0 ? 'Tambahkan kategori terlebih dahulu' : undefined}
              >
                <Icon name="plus" size={18} /> Tambah rental
              </button>
            )}
            {activePage === 'kategori' && isAdmin && (
              <button className="button button-primary" onClick={() => setModal({ type: 'category', record: null })}>
                <Icon name="plus" size={18} /> Tambah kategori
              </button>
            )}
          </section>

          {pageError && (
            <div className="error-banner" role="alert">
              <span>{pageError}</span>
              <button className="text-button" onClick={refresh}>Coba lagi</button>
            </div>
          )}

          {activePage === 'dashboard' && isAdmin && (
            <Dashboard
              rentals={rentals}
              categories={categories}
              loading={loading}
              onOpenRentals={() => setActivePage('rental')}
              onOpenCategories={() => setActivePage('kategori')}
              onAddRental={() => setModal({ type: 'rental', record: null })}
            />
          )}

          {activePage === 'catalog' && !isAdmin && (
            <VehicleCatalogue
              vehicles={filteredVehicles}
              loading={loading}
              query={query}
              setQuery={setQuery}
              dateFrom={dateFrom}
              setDateFrom={setDateFrom}
              dateTo={dateTo}
              setDateTo={setDateTo}
              onSearch={refresh}
              onBook={(vehicle) => setModal({ type: 'booking', vehicle })}
            />
          )}

          {activePage === 'fleet' && isAdmin && (
            <FleetPage
              vehicles={filteredVehicles}
              loading={loading}
              onEdit={(record) => setModal({ type: 'vehicle', record })}
              onDelete={(record) => deleteRecord('vehicle', record)}
            />
          )}

          {activePage === 'bookings' && isAdmin && (
            <BookingsPage
              bookings={bookings}
              admin
              loading={loading}
              onUpdateStatus={updateBookingStatus}
            />
          )}

          {activePage === 'myBookings' && !isAdmin && (
            <BookingsPage
              bookings={bookings}
              loading={loading}
              onCancel={cancelBooking}
            />
          )}

          {activePage === 'rental' && isAdmin && (
            <RentalPage
              rentals={filteredRentals}
              total={rentals.length}
              categories={categories}
              query={query}
              setQuery={setQuery}
              categoryFilter={categoryFilter}
              setCategoryFilter={setCategoryFilter}
              loading={loading}
              onEdit={(record) => setModal({ type: 'rental', record })}
              onDelete={(record) => deleteRecord('rental', record)}
            />
          )}

          {activePage === 'kategori' && isAdmin && (
            <CategoryPage
              categories={categories}
              vehicles={vehicles}
              loading={loading}
              onEdit={(record) => setModal({ type: 'category', record })}
              onDelete={(record) => deleteRecord('category', record)}
            />
          )}

          <footer className="page-footer">
            <span><span className="footer-dot" /> Sistem rental mobil</span>
            <span>API <code>{getApiBase()}</code></span>
          </footer>
        </div>
      </main>

      {modal && (
        <Modal onClose={() => setModal(null)}>
          {modal.type === 'rental' && (
            <RentalForm
              record={modal.record}
              categories={categories}
              onSubmit={saveRental}
              onClose={() => setModal(null)}
            />
          )}
          {modal.type === 'category' && (
            <CategoryForm
              record={modal.record}
              onSubmit={saveCategory}
              onClose={() => setModal(null)}
            />
          )}
          {modal.type === 'vehicle' && (
            <VehicleForm
              record={modal.record}
              categories={categories}
              onSubmit={saveVehicle}
              onClose={() => setModal(null)}
            />
          )}
          {modal.type === 'booking' && (
            <BookingForm
              vehicle={modal.vehicle}
              user={user}
              minDate={dateFrom || todayInputDate()}
              onSubmit={createBooking}
              onClose={() => setModal(null)}
            />
          )}
        </Modal>
      )}

      {toast && <div className="toast" role="status"><Icon name="check" size={17} />{toast}</div>}
    </div>
  );
}

function Dashboard({ rentals, categories, loading, onOpenRentals, onOpenCategories, onAddRental }) {
  const cityCount = new Set(rentals.map((rental) => rental.rental?.kota).filter(Boolean)).size;
  const recentRentals = [...rentals]
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    .slice(0, 5);

  return (
    <>
      <section className="welcome-banner">
        <div className="welcome-copy">
          <span className="welcome-kicker">RUANG KERJA ANDA</span>
          <h2>Semua perjalanan<br />dimulai dari sini.</h2>
          <p>Atur data rental dan kategori dengan lebih mudah dalam satu tempat.</p>
          <button className="button button-light" onClick={onAddRental} disabled={categories.length === 0}>
            <Icon name="plus" size={17} /> Tambah rental
          </button>
        </div>
        <div className="welcome-art" aria-hidden="true">
          <div className="art-sun" /><div className="art-road" /><div className="art-hill art-hill-back" /><div className="art-hill art-hill-front" />
          <div className="art-card"><Icon name="carFront" size={63} /></div>
          <span className="art-sparkle sparkle-one">✳</span><span className="art-sparkle sparkle-two">✦</span>
        </div>
        <div className="banner-index">01 <span>/</span> 03</div>
      </section>

      <section className="stats-grid" aria-label="Statistik rental">
        <StatCard label="Total rental" value={rentals.length} note="Data rental terdaftar" icon="car" tone="green" loading={loading} />
        <StatCard label="Kategori aktif" value={categories.length} note="Jenis layanan tersedia" icon="tag" tone="blue" loading={loading} />
        <StatCard label="Kota terjangkau" value={cityCount} note="Lokasi operasional" icon="pin" tone="orange" loading={loading} />
      </section>

      <section className="dashboard-lower">
        <div className="panel recent-panel">
          <div className="panel-heading">
            <div><span className="section-overline">DATA TERBARU</span><h2>Rental terbaru</h2></div>
            <button className="subtle-link" onClick={onOpenRentals}>Lihat semua <Icon name="arrow" size={15} /></button>
          </div>
          {loading && rentals.length === 0 ? (
            <div className="loading-state"><span className="spinner" /> Memuat data rental...</div>
          ) : recentRentals.length === 0 ? (
            <EmptyState icon="car" title="Belum ada data rental" description="Tambahkan rental pertama Anda untuk mulai mengelola layanan." />
          ) : (
            <div className="recent-list">
              {recentRentals.map((rental) => (
                <div className="recent-row" key={rental._id}>
                  <div className="car-thumb"><Icon name="carFront" size={23} /></div>
                  <div className="recent-main"><strong>{rentalName(rental)}</strong><span><Icon name="pin" size={13} /> {rental.rental?.kota || 'Lokasi belum diatur'}</span></div>
                  <span className="category-chip">{categoryName(rental.kategoriId)}</span>
                  <span className="recent-date">{formatDate(rental.createdAt)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <aside className="panel quick-panel">
          <div className="panel-heading"><div><span className="section-overline">AKSES CEPAT</span><h2>Kelola data</h2></div></div>
          <button className="quick-link" onClick={onOpenRentals}>
            <span className="quick-icon green-icon"><Icon name="car" size={19} /></span>
            <span><strong>Data rental</strong><small>{rentals.length} rental terdaftar</small></span>
            <Icon name="arrow" size={16} />
          </button>
          <button className="quick-link" onClick={onOpenCategories}>
            <span className="quick-icon blue-icon"><Icon name="tag" size={19} /></span>
            <span><strong>Kategori</strong><small>{categories.length} kategori tersedia</small></span>
            <Icon name="arrow" size={16} />
          </button>
          <div className="quick-tip"><span>IDE KECIL</span><p>Gunakan kategori untuk merapikan dan mengelompokkan data rental.</p></div>
        </aside>
      </section>
    </>
  );
}

function StatCard({ label, value, note, icon, tone, loading }) {
  return (
    <article className="stat-card">
      <span className={`stat-icon ${tone}`}><Icon name={icon} size={20} /></span>
      <span className="stat-label">{label}</span>
      <strong className="stat-value">{loading ? <span className="skeleton" /> : value}</strong>
      <span className="stat-note">{note}</span>
      <span className={`stat-trend ${tone}`}><Icon name="arrow" size={14} /></span>
    </article>
  );
}

function VehicleCatalogue({
  vehicles,
  loading,
  query,
  setQuery,
  dateFrom,
  setDateFrom,
  dateTo,
  setDateTo,
  onSearch,
  onBook,
}) {
  return (
    <section className="catalogue-section">
      <div className="catalogue-toolbar panel">
        <label className="search-field"><Icon name="search" size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari mobil, merek, atau lokasi..." /></label>
        <label className="date-filter"><span>Mulai sewa</span><input type="date" min={todayInputDate()} value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} /></label>
        <label className="date-filter"><span>Selesai sewa</span><input type="date" min={dateFrom || todayInputDate()} value={dateTo} onChange={(event) => setDateTo(event.target.value)} /></label>
        <button className="button button-outline" onClick={onSearch} disabled={loading}>{loading ? 'Memeriksa...' : <><Icon name="search" size={16} /> Cek mobil</>}</button>
      </div>
      {dateFrom && dateTo && dateTo <= dateFrom && <p className="form-hint">Tanggal selesai harus setelah tanggal mulai.</p>}
      {loading && vehicles.length === 0 ? (
        <div className="panel"><div className="loading-state"><span className="spinner" /> Memuat katalog mobil...</div></div>
      ) : vehicles.length === 0 ? (
        <div className="panel"><EmptyState icon="car" title="Belum ada mobil tersedia" description={dateFrom && dateTo ? 'Tidak ada mobil yang tersedia pada tanggal tersebut. Coba rentang tanggal lain.' : 'Admin rental belum menambahkan armada yang dapat dibooking.'} /></div>
      ) : (
        <div className="vehicle-grid">
          {vehicles.map((vehicle) => (
            <article className="vehicle-card" key={vehicle._id}>
              <div className="vehicle-photo">
                {vehicle.gambar
                  ? <img src={vehicle.gambar} alt={`${vehicle.merek} ${vehicle.model}`} loading="lazy" onError={(event) => { event.currentTarget.style.display = 'none'; }} />
                  : <div className="vehicle-photo-placeholder"><Icon name="carFront" size={47} /><span>RODA RENTAL</span></div>}
                <span className="vehicle-available"><i /> Tersedia</span>
                {vehicle.kategoriId && <span className="vehicle-category">{categoryName(vehicle.kategoriId)}</span>}
              </div>
              <div className="vehicle-card-body">
                <div className="vehicle-title-row"><div><span className="vehicle-brand">{vehicle.merek}</span><h2>{vehicle.nama}</h2><p>{vehicle.model}</p></div></div>
                <div className="vehicle-specs"><span><Icon name="car" size={15} />{vehicle.jumlahKursi} kursi</span><span><Icon name="settings" size={15} />{vehicle.transmisi}</span><span><Icon name="pin" size={15} />{vehicle.lokasi}</span></div>
                {vehicle.deskripsi && <p className="vehicle-description">{vehicle.deskripsi}</p>}
                <div className="vehicle-card-footer"><div><strong>{formatCurrency(vehicle.hargaPerHari)}</strong><span> / hari</span></div><button className="button button-primary" onClick={() => onBook(vehicle)}>Booking mobil <Icon name="arrow" size={15} /></button></div>
              </div>
            </article>
          ))}
        </div>
      )}
      <p className="catalogue-note"><Icon name="check" size={15} /> Ketersediaan dicek berdasarkan booking yang menunggu konfirmasi atau sudah disetujui.</p>
    </section>
  );
}

function FleetPage({ vehicles, loading, onEdit, onDelete }) {
  return (
    <section className="panel data-panel">
      <div className="data-toolbar"><div className="result-count"><strong>Inventaris aktif</strong><span>{vehicles.length} mobil</span></div><span className="fleet-description">Harga dan spesifikasi ditampilkan pada katalog konsumen.</span></div>
      {loading && vehicles.length === 0 ? <div className="loading-state"><span className="spinner" /> Memuat armada...</div> : vehicles.length === 0 ? (
        <EmptyState icon="car" title="Belum ada inventaris" description="Tambahkan mobil dengan harga sewa dan spesifikasi agar konsumen dapat booking." />
      ) : (
        <div className="table-scroll"><table><thead><tr><th>MOBIL</th><th>LOKASI</th><th>SPESIFIKASI</th><th>HARGA / HARI</th><th>KATEGORI</th><th><span className="sr-only">Aksi</span></th></tr></thead><tbody>
          {vehicles.map((vehicle) => (
            <tr key={vehicle._id}><td><div className="table-name"><span className="table-car car-color-0"><Icon name="carFront" size={19} /></span><span><strong>{vehicle.nama}</strong><small>{vehicle.merek} · {vehicle.model}</small></span></div></td><td>{vehicle.lokasi}</td><td>{vehicle.jumlahKursi} kursi · {vehicle.transmisi}</td><td>{formatCurrency(vehicle.hargaPerHari)}</td><td><span className="category-chip">{categoryName(vehicle.kategoriId)}</span></td><td><div className="row-actions"><button className="icon-button" aria-label={`Edit ${vehicle.nama}`} onClick={() => onEdit(vehicle)}><Icon name="edit" size={17} /></button><button className="icon-button danger-hover" aria-label={`Hapus ${vehicle.nama}`} onClick={() => onDelete(vehicle)}><Icon name="trash" size={17} /></button></div></td></tr>
          ))}
        </tbody></table></div>
      )}
      <div className="table-footer"><span>{vehicles.length} mobil tampil di katalog</span><span>Mobil dengan booking aktif tidak dapat dihapus</span></div>
    </section>
  );
}

function bookingStatusLabel(status) {
  return ({
    menunggu: 'Menunggu konfirmasi',
    dikonfirmasi: 'Dikonfirmasi',
    ditolak: 'Ditolak',
    dibatalkan: 'Dibatalkan',
    selesai: 'Selesai',
  })[status] || status;
}

function BookingsPage({ bookings, admin = false, loading, onUpdateStatus, onCancel }) {
  return (
    <section className="booking-list">
      <div className="booking-intro panel"><div><span className="section-overline">{admin ? 'PEMESANAN KONSUMEN' : 'RIWAYAT PEMESANAN'}</span><h2>{admin ? 'Permintaan booking' : 'Perjalanan Anda'}</h2><p>{admin ? 'Konfirmasi atau tolak permintaan untuk menetapkan ketersediaan mobil.' : 'Booking berstatus menunggu atau dikonfirmasi memblokir tanggal yang dipilih.'}</p></div><span className="booking-total"><strong>{bookings.length}</strong><small>booking</small></span></div>
      {loading && bookings.length === 0 ? <div className="panel"><div className="loading-state"><span className="spinner" /> Memuat booking...</div></div> : bookings.length === 0 ? (
        <div className="panel"><EmptyState icon="clock" title={admin ? 'Belum ada booking masuk' : 'Belum ada booking'} description={admin ? 'Booking konsumen akan muncul di halaman ini.' : 'Pilih mobil di katalog untuk mulai memesan.'} /></div>
      ) : bookings.map((booking) => {
        const vehicle = booking.kendaraanId;
        const canCancel = !admin && ['menunggu', 'dikonfirmasi'].includes(booking.status);
        const canReview = admin && booking.status === 'menunggu';
        return (
          <article className="booking-card panel" key={booking._id}>
            <div className="booking-car-icon"><Icon name="carFront" size={25} /></div>
            <div className="booking-main"><div className="booking-heading"><div><span className="booking-ref">BOOKING · {booking._id.slice(-6).toUpperCase()}</span><h3>{vehicle?.nama || 'Mobil dihapus'}</h3><span className="booking-car-meta">{vehicle ? `${vehicle.merek} ${vehicle.model} · ${vehicle.lokasi}` : 'Informasi mobil tidak tersedia'}</span></div><span className={`booking-status status-${booking.status}`}>{bookingStatusLabel(booking.status)}</span></div>
              <div className="booking-details"><span><Icon name="clock" size={15} />{formatDate(booking.tanggalMulai)} — {formatDate(booking.tanggalSelesai)}</span><span>{booking.jumlahHari} hari</span>{admin && <span>{booking.namaKonsumen} · {booking.telepon}</span>}</div>
              {booking.catatan && <p className="booking-note">{booking.catatan}</p>}
              <div className="booking-footer"><span>Total <strong>{formatCurrency(booking.totalHarga)}</strong></span><span>Dibuat {formatDate(booking.createdAt)}</span>
                {canReview && <div className="booking-actions"><button className="button button-outline reject-button" onClick={() => onUpdateStatus(booking, 'ditolak')}>Tolak</button><button className="button button-primary" onClick={() => onUpdateStatus(booking, 'dikonfirmasi')}><Icon name="check" size={15} /> Konfirmasi</button></div>}
                {admin && booking.status === 'dikonfirmasi' && <button className="button button-outline" onClick={() => onUpdateStatus(booking, 'selesai')}>Tandai selesai</button>}
                {canCancel && <button className="button button-outline reject-button" onClick={() => onCancel(booking)}>Batalkan booking</button>}
              </div>
            </div>
          </article>
        );
      })}
    </section>
  );
}

function RentalPage({ rentals, total, categories, query, setQuery, categoryFilter, setCategoryFilter, loading, onEdit, onDelete }) {
  return (
    <section className="panel data-panel">
      <div className="data-toolbar">
        <div className="result-count"><strong>Semua rental</strong><span>{total} data</span></div>
        <div className="toolbar-controls">
          <label className="search-field"><Icon name="search" size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari nama atau lokasi..." /></label>
          <label className="select-wrap"><span className="sr-only">Filter kategori</span><select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}><option value="all">Semua kategori</option>{categories.map((category) => <option value={category._id} key={category._id}>{categoryName(category)}</option>)}</select></label>
        </div>
      </div>
      {loading && total === 0 ? (
        <div className="loading-state table-loading"><span className="spinner" /> Memuat data rental...</div>
      ) : rentals.length === 0 ? (
        <EmptyState icon="search" title={total ? 'Tidak ada hasil ditemukan' : 'Belum ada data rental'} description={total ? 'Coba kata kunci atau kategori lain.' : 'Rental yang ditambahkan akan muncul di sini.'} />
      ) : (
        <div className="table-scroll">
          <table>
            <thead><tr><th>NAMA RENTAL</th><th>LOKASI</th><th>KATEGORI</th><th>WAKTU SEWA</th><th>DITAMBAHKAN</th><th><span className="sr-only">Aksi</span></th></tr></thead>
            <tbody>{rentals.map((rental, index) => (
              <tr key={rental._id}>
                <td><div className="table-name"><span className={`table-car car-color-${index % 4}`}><Icon name="carFront" size={19} /></span><span><strong>{rentalName(rental)}</strong><small>{rental.rental?.nama || rental.alamat || 'Detail rental'}</small></span></div></td>
                <td><span className="location-cell"><Icon name="pin" size={15} />{rental.rental?.kota || rental.alamat || '—'}</span></td>
                <td><span className="category-chip">{categoryName(rental.kategoriId)}</span></td>
                <td><span className="duration-cell"><Icon name="clock" size={15} />{rental.waktuSewa ?? rental.waktusewa ?? '—'} <small>jam</small></span></td>
                <td className="date-cell">{formatDate(rental.createdAt)}</td>
                <td><div className="row-actions"><button className="icon-button" aria-label={`Edit ${rentalName(rental)}`} onClick={() => onEdit(rental)}><Icon name="edit" size={17} /></button><button className="icon-button danger-hover" aria-label={`Hapus ${rentalName(rental)}`} onClick={() => onDelete(rental)}><Icon name="trash" size={17} /></button></div></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
      <div className="table-footer"><span>Menampilkan <strong>{rentals.length}</strong> dari <strong>{total}</strong> rental</span><span>Data tersinkron dengan API</span></div>
    </section>
  );
}

function CategoryPage({ categories, vehicles, loading, onEdit, onDelete }) {
  return (
    <section className="category-section">
      <div className="category-intro"><div><span className="section-overline">PENGELOMPOKAN ARMADA</span><h2>Kategori kendaraan</h2><p>Kelompokkan mobil agar konsumen lebih mudah menemukan armada yang sesuai.</p></div><div className="category-total"><strong>{categories.length}</strong><span>kategori</span></div></div>
      {loading && categories.length === 0 ? (
        <div className="panel"><div className="loading-state"><span className="spinner" /> Memuat kategori...</div></div>
      ) : categories.length === 0 ? (
        <div className="panel"><EmptyState icon="tag" title="Belum ada kategori" description="Buat kategori pertama agar kendaraan dapat dikelompokkan." /></div>
      ) : (
        <div className="category-grid">{categories.map((category, index) => {
          const count = vehicles.filter((vehicle) => vehicle.kategoriId?._id === category._id || vehicle.kategoriId === category._id).length;
          return (
            <article className="category-card" key={category._id}>
              <div className="category-card-top"><span className={`category-art art-${index % 4}`}><Icon name="tag" size={21} /></span><div className="row-actions"><button className="icon-button" aria-label={`Edit kategori ${categoryName(category)}`} onClick={() => onEdit(category)}><Icon name="edit" size={17} /></button><button className="icon-button danger-hover" aria-label={`Hapus kategori ${categoryName(category)}`} onClick={() => onDelete(category)}><Icon name="trash" size={17} /></button></div></div>
              <span className="category-code">{category.kode || 'TANPA KODE'}</span><h3>{categoryName(category)}</h3>
              <div className="category-card-footer"><span>{count} mobil</span><span>{formatDate(category.createdAt)}</span></div>
            </article>
          );
        })}</div>
      )}
    </section>
  );
}

function EmptyState({ icon, title, description }) {
  return <div className="empty-state"><span className="empty-icon"><Icon name={icon} size={23} /></span><strong>{title}</strong><p>{description}</p></div>;
}

function Modal({ children, onClose }) {
  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><div className="modal-card" role="dialog" aria-modal="true">{children}</div></div>;
}

function ModalHeading({ eyebrow, title, description, onClose }) {
  return <div className="modal-heading"><div><span className="section-overline">{eyebrow}</span><h2>{title}</h2><p>{description}</p></div><button type="button" className="icon-button" aria-label="Tutup" onClick={onClose}><Icon name="close" size={19} /></button></div>;
}

function RentalForm({ record, categories, onSubmit, onClose }) {
  const [saving, setSaving] = useState(false);
  async function submit(event) {
    setSaving(true);
    await onSubmit(event);
    setSaving(false);
  }

  return (
    <form onSubmit={submit}>
      <ModalHeading eyebrow="DATA RENTAL" title={record ? 'Edit rental' : 'Tambah rental'} description="Lengkapi detail rental mobil di bawah ini." onClose={onClose} />
      <div className="form-grid">
        <label className="form-field full"><span>Nama rental mobil <b>*</b></span><input name="namaRental" defaultValue={record?.namaRental || record?.rentalmobil || ''} placeholder="Contoh: Roda Nusantara" required maxLength={100} /></label>
        <label className="form-field full"><span>Alamat <b>*</b></span><input name="alamat" defaultValue={record?.alamat || ''} placeholder="Jalan dan nomor" required maxLength={200} /></label>
        <label className="form-field"><span>Nama layanan rental</span><input name="rentalNama" defaultValue={record?.rental?.nama || ''} placeholder="Contoh: Sewa harian" maxLength={100} /></label>
        <label className="form-field"><span>Kota</span><input name="kota" defaultValue={record?.rental?.kota || 'Palembang'} placeholder="Nama kota" maxLength={100} /></label>
        <label className="form-field"><span>Waktu sewa (jam) <b>*</b></span><input name="waktuSewa" type="number" min="1" step="1" defaultValue={record?.waktuSewa ?? record?.waktusewa ?? ''} placeholder="12" required /></label>
        <label className="form-field"><span>Kategori <b>*</b></span><select name="kategoriId" defaultValue={record?.kategoriId?._id || record?.kategoriId || ''} required><option value="" disabled>Pilih kategori</option>{categories.map((category) => <option value={category._id} key={category._id}>{categoryName(category)}</option>)}</select></label>
      </div>
      <div className="modal-actions"><button type="button" className="button button-outline" onClick={onClose}>Batal</button><button type="submit" className="button button-primary" disabled={saving}>{saving ? 'Menyimpan...' : <><Icon name="check" size={17} />{record ? 'Simpan perubahan' : 'Simpan rental'}</>}</button></div>
    </form>
  );
}

function CategoryForm({ record, onSubmit, onClose }) {
  const [saving, setSaving] = useState(false);
  async function submit(event) {
    setSaving(true);
    await onSubmit(event);
    setSaving(false);
  }

  return (
    <form onSubmit={submit}>
      <ModalHeading eyebrow="KATEGORI" title={record ? 'Edit kategori' : 'Tambah kategori'} description="Buat label yang mudah dikenali untuk rental Anda." onClose={onClose} />
      <div className="form-grid">
        <label className="form-field"><span>Kode kategori <b>*</b></span><input name="kode" defaultValue={record?.kode || ''} placeholder="Contoh: REG" required maxLength={12} /></label>
        <label className="form-field"><span>Nama kategori <b>*</b></span><input name="nama" defaultValue={record?.nama || ''} placeholder="Contoh: Reguler" required maxLength={60} /></label>
      </div>
      <div className="modal-actions"><button type="button" className="button button-outline" onClick={onClose}>Batal</button><button type="submit" className="button button-primary" disabled={saving}>{saving ? 'Menyimpan...' : <><Icon name="check" size={17} />Simpan kategori</>}</button></div>
    </form>
  );
}

function VehicleForm({ record, categories, onSubmit, onClose }) {
  const [saving, setSaving] = useState(false);
  async function submit(event) {
    setSaving(true);
    await onSubmit(event);
    setSaving(false);
  }

  return (
    <form onSubmit={submit}>
      <ModalHeading eyebrow="INVENTARIS MOBIL" title={record ? 'Edit data mobil' : 'Tambah mobil'} description="Mobil aktif akan tampil di katalog konsumen untuk dibooking." onClose={onClose} />
      <div className="form-grid">
        <label className="form-field full"><span>Nama tampilan mobil <b>*</b></span><input name="nama" defaultValue={record?.nama || ''} placeholder="Contoh: Avanza Veloz" maxLength={100} required /></label>
        <label className="form-field"><span>Merek <b>*</b></span><input name="merek" defaultValue={record?.merek || ''} placeholder="Toyota" maxLength={60} required /></label>
        <label className="form-field"><span>Model / tahun <b>*</b></span><input name="model" defaultValue={record?.model || ''} placeholder="Veloz 2024" maxLength={60} required /></label>
        <label className="form-field"><span>Harga per hari (Rp) <b>*</b></span><input name="hargaPerHari" type="number" min="1" step="1000" defaultValue={record?.hargaPerHari || ''} placeholder="450000" required /></label>
        <label className="form-field"><span>Jumlah kursi <b>*</b></span><input name="jumlahKursi" type="number" min="1" max="30" step="1" defaultValue={record?.jumlahKursi || 5} required /></label>
        <label className="form-field"><span>Transmisi <b>*</b></span><select name="transmisi" defaultValue={record?.transmisi || 'Matic'}><option>Matic</option><option>Manual</option></select></label>
        <label className="form-field"><span>Kategori</span><select name="kategoriId" defaultValue={record?.kategoriId?._id || record?.kategoriId || ''}><option value="">Tanpa kategori</option>{categories.map((category) => <option value={category._id} key={category._id}>{categoryName(category)}</option>)}</select></label>
        <label className="form-field"><span>Kota / lokasi <b>*</b></span><input name="lokasi" defaultValue={record?.lokasi || ''} placeholder="Palembang" maxLength={100} required /></label>
        <label className="form-field full"><span>URL foto (opsional)</span><input name="gambar" type="url" defaultValue={record?.gambar || ''} placeholder="https://contoh.com/foto-mobil.jpg" maxLength={2048} /></label>
        <label className="form-field full"><span>Deskripsi (opsional)</span><textarea name="deskripsi" defaultValue={record?.deskripsi || ''} placeholder="Jelaskan fasilitas atau ketentuan sewa." maxLength={500} rows="3" /></label>
      </div>
      <div className="modal-actions"><button type="button" className="button button-outline" onClick={onClose}>Batal</button><button type="submit" className="button button-primary" disabled={saving}>{saving ? 'Menyimpan...' : <><Icon name="check" size={17} />{record ? 'Simpan perubahan' : 'Simpan mobil'}</>}</button></div>
    </form>
  );
}

function BookingForm({ vehicle, user, minDate, onSubmit, onClose }) {
  const [saving, setSaving] = useState(false);
  const [startDate, setStartDate] = useState(minDate);
  const [endDate, setEndDate] = useState('');
  const days = startDate && endDate
    ? Math.max(0, Math.ceil((new Date(`${endDate}T00:00:00`) - new Date(`${startDate}T00:00:00`)) / 86400000))
    : 0;

  async function submit(event) {
    setSaving(true);
    await onSubmit(event);
    setSaving(false);
  }

  return (
    <form onSubmit={submit}>
      <ModalHeading eyebrow="PERMINTAAN SEWA" title="Booking mobil" description="Lengkapi tanggal dan kontak. Booking menunggu persetujuan admin." onClose={onClose} />
      <div className="booking-summary"><div className="booking-summary-icon"><Icon name="carFront" size={25} /></div><div><strong>{vehicle.nama}</strong><span>{vehicle.merek} {vehicle.model} · {vehicle.lokasi}</span></div><b>{formatCurrency(vehicle.hargaPerHari)} / hari</b></div>
      <div className="form-grid">
        <label className="form-field"><span>Nama pemesan <b>*</b></span><input name="namaKonsumen" defaultValue={user?.nama || ''} maxLength={80} required /></label>
        <label className="form-field"><span>Nomor WhatsApp <b>*</b></span>        <input name="telepon" type="tel" placeholder="08xxxxxxxxxx" pattern="[-+0-9\s().]{8,25}" maxLength={25} required /></label>
        <label className="form-field"><span>Tanggal mulai <b>*</b></span><input name="tanggalMulai" type="date" min={todayInputDate()} value={startDate} onChange={(event) => { setStartDate(event.target.value); if (endDate && endDate <= event.target.value) setEndDate(''); }} required /></label>
        <label className="form-field"><span>Tanggal selesai <b>*</b></span><input name="tanggalSelesai" type="date" min={startDate || todayInputDate()} value={endDate} onChange={(event) => setEndDate(event.target.value)} required /></label>
        <label className="form-field full"><span>Catatan (opsional)</span><textarea name="catatan" placeholder="Permintaan khusus atau detail penjemputan." maxLength={500} rows="3" /></label>
      </div>
      <div className="booking-estimate"><span>{days ? `${days} hari × ${formatCurrency(vehicle.hargaPerHari)}` : 'Pilih tanggal sewa untuk melihat estimasi'}</span><strong>{formatCurrency(days * vehicle.hargaPerHari)}</strong></div>
      <div className="modal-actions"><button type="button" className="button button-outline" onClick={onClose}>Batal</button><button type="submit" className="button button-primary" disabled={saving || !days}>{saving ? 'Mengirim...' : 'Kirim permintaan booking'}</button></div>
    </form>
  );
}

function AuthLoading() {
  return (
    <main className="auth-loading">
      <span className="brand-mark"><Icon name="carFront" size={23} /></span>
      <span className="spinner" />
      <p>Memeriksa sesi Anda...</p>
    </main>
  );
}

function LoginPage({ onSubmit, onRegister, error, onRetry }) {
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [isRegister, setIsRegister] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSubmitting(true);
    setFormError('');

    try {
      if (isRegister) {
        const password = form.get('password');
        if (password !== form.get('passwordConfirm')) {
          throw new Error('Konfirmasi password tidak sama.');
        }
        await onRegister({
          nama: form.get('nama').trim(),
          username: form.get('username').trim(),
          email: form.get('email').trim(),
          password,
        });
      } else {
        await onSubmit({
          username: form.get('username').trim(),
          password: form.get('password'),
        });
      }
    } catch (loginError) {
      setFormError(getErrorMessage(loginError));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="login-shell">
      <section className="login-story">
        <a className="brand login-brand" href="/" aria-label="Roda home">
          <span className="brand-mark"><Icon name="carFront" size={23} /></span>
          <span className="brand-copy"><strong>roda<span>.</span></strong><small>RENTAL MANAGEMENT</small></span>
        </a>
        <div className="login-story-copy">
          <span className="welcome-kicker">RUANG KERJA RENTAL ANDA</span>
          <h1>Semua perjalanan<br />dimulai dari sini.</h1>
          <p>Kelola rental mobil, kategori, dan informasi layanan Anda dalam satu ruang kerja yang praktis.</p>
          <div className="login-illustration" aria-hidden="true">
            <div className="login-illustration-sun" />
            <div className="login-illustration-road" />
            <div className="login-illustration-car"><Icon name="carFront" size={76} /></div>
            <span className="login-illustration-sparkle">✳</span>
          </div>
        </div>
        <span className="login-story-footer"><span className="footer-dot" /> RENTAL MANAGEMENT, MADE SIMPLE</span>
      </section>

      <section className="login-side">
        <div className="login-form-wrap">
          <div className="login-mobile-brand">
            <span className="brand-mark"><Icon name="carFront" size={23} /></span>
            <span className="brand-copy"><strong>roda<span>.</span></strong><small>RENTAL MANAGEMENT</small></span>
          </div>
          <div className="login-heading">
            <span className="section-overline">{isRegister ? 'MULAI PETUALANGAN' : 'SELAMAT DATANG KEMBALI'}</span>
            <h2>{isRegister ? 'Buat akun konsumen' : 'Masuk ke akun Anda'}</h2>
            <p>{isRegister ? 'Daftar untuk booking mobil dan melacak pemesanan Anda.' : 'Masukkan username dan password untuk melanjutkan.'}</p>
          </div>
          {(formError || error) && (
            <div className="login-error" role="alert">
              <span>{formError || error}</span>
              {onRetry && <button type="button" onClick={onRetry}>Coba lagi</button>}
            </div>
          )}
          <form className="login-form" onSubmit={handleSubmit} key={isRegister ? 'register' : 'login'}>
            {isRegister && (
              <>
                <label className="form-field">
                  <span>Nama lengkap</span>
                  <input name="nama" type="text" autoComplete="name" placeholder="Nama Anda" minLength="2" maxLength="80" required autoFocus />
                </label>
                <label className="form-field">
                  <span>Email</span>
                  <input name="email" type="email" autoComplete="email" placeholder="nama@email.com" maxLength="254" required />
                </label>
              </>
            )}
            <label className="form-field">
              <span>Username</span>
              <input name="username" type="text" autoComplete="username" placeholder="Username Anda" minLength="3" maxLength="30" pattern="[-a-zA-Z0-9_.]+" required autoFocus={!isRegister} />
            </label>
            <label className="form-field">
              <span>Password</span>
              <input name="password" type="password" autoComplete={isRegister ? 'new-password' : 'current-password'} placeholder="Masukkan password" minLength={isRegister ? 10 : undefined} maxLength="128" required />
            </label>
            {isRegister && (
              <label className="form-field">
                <span>Konfirmasi password</span>
                <input name="passwordConfirm" type="password" autoComplete="new-password" placeholder="Ulangi password" minLength="10" maxLength="128" required />
              </label>
            )}
            <button type="submit" className="button button-primary login-submit" disabled={submitting}>
              {submitting ? (isRegister ? 'Membuat akun...' : 'Memverifikasi...') : <>{isRegister ? 'Daftar & lanjutkan' : 'Masuk ke workspace'} <Icon name="arrow" size={16} /></>}
            </button>
          </form>
          <button type="button" className="auth-mode-toggle" onClick={() => { setIsRegister(!isRegister); setFormError(''); }}>
            {isRegister ? <>Sudah memiliki akun? <strong>Masuk</strong></> : <>Belum punya akun? <strong>Daftar sebagai konsumen</strong></>}
          </button>
          {!isRegister && <p className="admin-login-hint">Admin rental masuk menggunakan akun yang dikonfigurasi di backend.</p>}
          <p className="login-security"><Icon name="key" size={15} /> Autentikasi dilindungi Bearer token.</p>
        </div>
        <footer className="login-footer">© Roda Rental Management</footer>
      </section>
    </main>
  );
}

export default App;
