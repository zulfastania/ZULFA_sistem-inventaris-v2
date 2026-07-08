import React, { useState, useMemo, useRef } from "react";
import {
  ShoppingCart, Package, BarChart3, Warehouse, Plus, Minus, Trash2,
  Receipt, AlertTriangle, Building2, TrendingUp, Search, X, Check,
  ClipboardList, Boxes, Store, Users, MapPin, ArrowRight, PackagePlus,
  PackageMinus, CircleAlert, ChevronDown
} from "lucide-react";

const BRANCHES = ["Jakarta", "Bandung", "Surabaya"];

const INITIAL_PRODUCTS = [
  { id: "P001", sku: "SKU-1001", nama: "Shampoo Anti Ketombe 170ml", kategori: "Kebersihan", harga: 25000, satuan: "pcs", minStok: 15, stok: { Jakarta: 42, Bandung: 18, Surabaya: 9 }, aktif: true },
  { id: "P002", sku: "SKU-1002", nama: "Sabun Mandi Cair 250ml", kategori: "Kebersihan", harga: 18000, satuan: "pcs", minStok: 15, stok: { Jakarta: 30, Bandung: 22, Surabaya: 14 }, aktif: true },
  { id: "P003", sku: "SKU-1003", nama: "Pasta Gigi 190g", kategori: "Kebersihan", harga: 12000, satuan: "pcs", minStok: 20, stok: { Jakarta: 25, Bandung: 12, Surabaya: 31 }, aktif: true },
  { id: "P004", sku: "SKU-1004", nama: "Beras Premium 5kg", kategori: "Sembako", harga: 68000, satuan: "karung", minStok: 10, stok: { Jakarta: 20, Bandung: 8, Surabaya: 16 }, aktif: true },
  { id: "P005", sku: "SKU-1005", nama: "Minyak Goreng 2L", kategori: "Sembako", harga: 34000, satuan: "botol", minStok: 12, stok: { Jakarta: 16, Bandung: 24, Surabaya: 7 }, aktif: true },
  { id: "P006", sku: "SKU-1006", nama: "Kopi Sachet isi 10", kategori: "Minuman", harga: 15000, satuan: "pack", minStok: 15, stok: { Jakarta: 33, Bandung: 19, Surabaya: 21 }, aktif: true },
  { id: "P007", sku: "SKU-1007", nama: "Teh Celup isi 25", kategori: "Minuman", harga: 11000, satuan: "pack", minStok: 15, stok: { Jakarta: 28, Bandung: 11, Surabaya: 17 }, aktif: true },
  { id: "P008", sku: "SKU-1008", nama: "Mie Instan Goreng", kategori: "Makanan", harga: 3500, satuan: "pcs", minStok: 40, stok: { Jakarta: 80, Bandung: 55, Surabaya: 62 }, aktif: true },
  { id: "P009", sku: "SKU-1009", nama: "Deterjen Bubuk 800g", kategori: "Kebersihan", harga: 22000, satuan: "pack", minStok: 10, stok: { Jakarta: 14, Bandung: 9, Surabaya: 6 }, aktif: true },
  { id: "P010", sku: "SKU-1010", nama: "Air Mineral 600ml", kategori: "Minuman", harga: 4000, satuan: "botol", minStok: 40, stok: { Jakarta: 90, Bandung: 47, Surabaya: 38 }, aktif: true },
];

const rupiah = (n) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(n || 0);

function timestamp() {
  const d = new Date();
  return d.toLocaleString("id-ID", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export default function SistemInventarisRetail() {
  const [products, setProducts] = useState(INITIAL_PRODUCTS);
  const [ordersByBranch, setOrdersByBranch] = useState({ Jakarta: [], Bandung: [], Surabaya: [] });
  const [damageLog, setDamageLog] = useState([]);
  const [role, setRole] = useState("kasir");
  const [branch, setBranch] = useState("Jakarta");
  const [managerBranch, setManagerBranch] = useState("Semua Cabang");
  const [showArch, setShowArch] = useState(false);
  const orderCounter = useRef(1);

  const [cart, setCart] = useState([]);
  const [search, setSearch] = useState("");
  const [payMethod, setPayMethod] = useState("Cash");
  const [receipt, setReceipt] = useState(null);
  const [cartError, setCartError] = useState("");

  const [managerTab, setManagerTab] = useState("dashboard");
  const [newProduct, setNewProduct] = useState({ nama: "", kategori: "", harga: "", satuan: "pcs", minStok: 10 });

  const [gudangTab, setGudangTab] = useState("stok");
  const [restockQty, setRestockQty] = useState({});
  const [damageQty, setDamageQty] = useState({});
  const [damageReason, setDamageReason] = useState({});

  const filteredProducts = useMemo(() => {
    return products.filter(
      (p) => p.aktif && p.nama.toLowerCase().includes(search.toLowerCase())
    );
  }, [products, search]);

  function addToCart(product) {
    setCartError("");
    setCart((prev) => {
      const existing = prev.find((c) => c.id === product.id);
      if (existing) {
        return prev.map((c) => (c.id === product.id ? { ...c, qty: c.qty + 1 } : c));
      }
      return [...prev, { id: product.id, qty: 1 }];
    });
  }

  function changeQty(id, delta) {
    setCart((prev) =>
      prev
        .map((c) => (c.id === id ? { ...c, qty: c.qty + delta } : c))
        .filter((c) => c.qty > 0)
    );
  }

  function removeFromCart(id) {
    setCart((prev) => prev.filter((c) => c.id !== id));
  }

  const cartDetailed = cart.map((c) => {
    const p = products.find((p) => p.id === c.id);
    return { ...c, produk: p, subtotal: p ? p.harga * c.qty : 0 };
  });
  const cartTotal = cartDetailed.reduce((s, c) => s + c.subtotal, 0);

  function checkout() {
    setCartError("");
    for (const item of cartDetailed) {
      const stokTersedia = item.produk.stok[branch];
      if (item.qty > stokTersedia) {
        setCartError(
          `Stok "${item.produk.nama}" di cabang ${branch} hanya tersisa ${stokTersedia} ${item.produk.satuan}.`
        );
        return;
      }
    }
    const orderId = `ORD-${branch.slice(0, 3).toUpperCase()}-${String(orderCounter.current).padStart(4, "0")}`;
    orderCounter.current += 1;
    const order = {
      id: orderId,
      branch,
      tanggal: timestamp(),
      items: cartDetailed.map((c) => ({
        nama: c.produk.nama, qty: c.qty, harga: c.produk.harga, subtotal: c.subtotal,
      })),
      total: cartTotal,
      metode: payMethod,
    };
    setProducts((prev) =>
      prev.map((p) => {
        const inCart = cart.find((c) => c.id === p.id);
        if (!inCart) return p;
        return { ...p, stok: { ...p.stok, [branch]: p.stok[branch] - inCart.qty } };
      })
    );
    setOrdersByBranch((prev) => ({ ...prev, [branch]: [order, ...prev[branch]] }));
    setReceipt(order);
    setCart([]);
  }

  const allOrders = useMemo(
    () => Object.values(ordersByBranch).flat().sort((a, b) => (a.id < b.id ? 1 : -1)),
    [ordersByBranch]
  );

  const ordersForManager = managerBranch === "Semua Cabang" ? allOrders : ordersByBranch[managerBranch];

  const totalPenjualan = ordersForManager.reduce((s, o) => s + o.total, 0);
  const jumlahTransaksi = ordersForManager.length;

  const produkTerlaris = useMemo(() => {
    const map = {};
    ordersForManager.forEach((o) =>
      o.items.forEach((it) => {
        map[it.nama] = (map[it.nama] || 0) + it.qty;
      })
    );
    return Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [ordersForManager]);

  function updateHarga(id, harga) {
    setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, harga: Number(harga) || 0 } : p)));
  }

  function toggleAktif(id) {
    setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, aktif: !p.aktif } : p)));
  }

  function deleteProduct(id) {
    setProducts((prev) => prev.filter((p) => p.id !== id));
  }

  function addProduct() {
    if (!newProduct.nama.trim() || !newProduct.harga) return;
    const id = "P" + String(Date.now()).slice(-6);
    setProducts((prev) => [
      ...prev,
      {
        id, sku: "SKU-" + String(Date.now()).slice(-4),
        nama: newProduct.nama, kategori: newProduct.kategori || "Umum",
        harga: Number(newProduct.harga), satuan: newProduct.satuan,
        minStok: Number(newProduct.minStok) || 10,
        stok: { Jakarta: 0, Bandung: 0, Surabaya: 0 }, aktif: true,
      },
    ]);
    setNewProduct({ nama: "", kategori: "", harga: "", satuan: "pcs", minStok: 10 });
  }

  function doRestock(productId) {
    const qty = Number(restockQty[productId]) || 0;
    if (qty <= 0) return;
    setProducts((prev) =>
      prev.map((p) =>
        p.id === productId ? { ...p, stok: { ...p.stok, [branch]: p.stok[branch] + qty } } : p
      )
    );
    setRestockQty((prev) => ({ ...prev, [productId]: "" }));
  }

  function doDamage(productId) {
    const qty = Number(damageQty[productId]) || 0;
    const p = products.find((p) => p.id === productId);
    if (qty <= 0 || !p || qty > p.stok[branch]) return;
    setProducts((prev) =>
      prev.map((p) =>
        p.id === productId ? { ...p, stok: { ...p.stok, [branch]: p.stok[branch] - qty } } : p
      )
    );
    setDamageLog((prev) => [
      { id: Date.now(), produk: p.nama, branch, qty, alasan: damageReason[productId] || "Tidak disebutkan", tanggal: timestamp() },
      ...prev,
    ]);
    setDamageQty((prev) => ({ ...prev, [productId]: "" }));
    setDamageReason((prev) => ({ ...prev, [productId]: "" }));
  }

  const lowStockAtBranch = products.filter((p) => p.aktif && p.stok[branch] <= p.minStok);

  return (
    <div style={{ fontFamily: "'Inter', system-ui, sans-serif", background: "#EEF2F0", minHeight: "100vh", color: "#12231F" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&family=IBM+Plex+Mono:wght@400;500;600&display=swap');
        * { box-sizing: border-box; }
        .sgf { font-family: 'Space Grotesk', sans-serif; }
        .mono { font-family: 'IBM Plex Mono', monospace; }
        button { cursor: pointer; font-family: inherit; }
        input, select { font-family: inherit; }
        @keyframes pulseDot { 0%,100% { opacity: 1; } 50% { opacity: 0.35; } }
        .pulse { animation: pulseDot 2s ease-in-out infinite; }
        ::-webkit-scrollbar { width: 8px; height: 8px; }
        ::-webkit-scrollbar-thumb { background: #C7CFCB; border-radius: 8px; }
      `}</style>

      {/* Top bar */}
      <div style={{ background: "#163832", color: "#EFF6F2", padding: "14px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 34, height: 34, borderRadius: 8, background: "#E3A008", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Store size={19} color="#163832" />
          </div>
          <div>
            <div className="sgf" style={{ fontSize: 17, fontWeight: 700, letterSpacing: 0.2 }}>TokoNusantara POS</div>
            <div className="mono" style={{ fontSize: 11, opacity: 0.65 }}>Sistem Manajemen Inventaris Terdistribusi</div>
          </div>
        </div>
        <button
          onClick={() => setShowArch((s) => !s)}
          style={{ background: showArch ? "#E3A008" : "rgba(255,255,255,0.08)", color: showArch ? "#163832" : "#EFF6F2", border: "1px solid rgba(255,255,255,0.25)", borderRadius: 8, padding: "8px 14px", fontSize: 13, fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}
        >
          <Building2 size={15} /> Arsitektur Sistem
        </button>
      </div>

      {/* Role tabs */}
      <div style={{ background: "#FFFFFF", borderBottom: "1px solid #DDE3E0", padding: "0 24px", display: "flex", gap: 4, overflowX: "auto" }}>
        {[
          { key: "kasir", label: "Kasir", icon: ShoppingCart },
          { key: "manager", label: "Manager Toko", icon: BarChart3 },
          { key: "gudang", label: "Staff Gudang", icon: Warehouse },
        ].map((r) => (
          <button
            key={r.key}
            onClick={() => { setRole(r.key); setShowArch(false); }}
            style={{
              background: "none", border: "none", borderBottom: role === r.key && !showArch ? "3px solid #163832" : "3px solid transparent",
              padding: "14px 16px", fontSize: 14, fontWeight: 600,
              color: role === r.key && !showArch ? "#163832" : "#6B7570",
              display: "flex", alignItems: "center", gap: 7,
            }}
          >
            <r.icon size={16} /> {r.label}
          </button>
        ))}
        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8, padding: "10px 0" }}>
          {(role === "kasir" || role === "gudang") && (
            <>
              <MapPin size={14} color="#6B7570" />
              <select value={branch} onChange={(e) => setBranch(e.target.value)} style={{ border: "1px solid #DDE3E0", borderRadius: 6, padding: "5px 8px", fontSize: 13, fontWeight: 600, background: "#F5F7F6" }}>
                {BRANCHES.map((b) => <option key={b}>{b}</option>)}
              </select>
            </>
          )}
        </div>
      </div>

      <div style={{ maxWidth: 1180, margin: "0 auto", padding: 24 }}>
        {showArch ? (
          <ArchitecturePanel products={products} ordersByBranch={ordersByBranch} />
        ) : role === "kasir" ? (
          <KasirView
            branch={branch}
            products={filteredProducts}
            search={search}
            setSearch={setSearch}
            cartDetailed={cartDetailed}
            cartTotal={cartTotal}
            addToCart={addToCart}
            changeQty={changeQty}
            removeFromCart={removeFromCart}
            payMethod={payMethod}
            setPayMethod={setPayMethod}
            checkout={checkout}
            cartError={cartError}
          />
        ) : role === "manager" ? (
          <ManagerView
            tab={managerTab} setTab={setManagerTab}
            managerBranch={managerBranch} setManagerBranch={setManagerBranch}
            products={products} ordersForManager={ordersForManager}
            totalPenjualan={totalPenjualan} jumlahTransaksi={jumlahTransaksi}
            produkTerlaris={produkTerlaris}
            updateHarga={updateHarga} toggleAktif={toggleAktif} deleteProduct={deleteProduct}
            newProduct={newProduct} setNewProduct={setNewProduct} addProduct={addProduct}
          />
        ) : (
          <GudangView
            tab={gudangTab} setTab={setGudangTab}
            branch={branch} products={products}
            restockQty={restockQty} setRestockQty={setRestockQty} doRestock={doRestock}
            damageQty={damageQty} setDamageQty={setDamageQty}
            damageReason={damageReason} setDamageReason={setDamageReason} doDamage={doDamage}
            lowStockAtBranch={lowStockAtBranch} damageLog={damageLog}
          />
        )}
      </div>

      {receipt && <ReceiptModal order={receipt} onClose={() => setReceipt(null)} />}
    </div>
  );
}

function Card({ children, style }) {
  return (
    <div style={{ background: "#FFFFFF", border: "1px solid #DDE3E0", borderRadius: 12, padding: 18, ...style }}>
      {children}
    </div>
  );
}

function KasirView({ branch, products, search, setSearch, cartDetailed, cartTotal, addToCart, changeQty, removeFromCart, payMethod, setPayMethod, checkout, cartError }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr", gap: 20, alignItems: "start" }}>
      <div>
        <div style={{ position: "relative", marginBottom: 16 }}>
          <Search size={16} color="#8A9490" style={{ position: "absolute", left: 12, top: 12 }} />
          <input
            value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari produk (nama, kategori)..."
            style={{ width: "100%", padding: "10px 12px 10px 36px", borderRadius: 10, border: "1px solid #DDE3E0", fontSize: 14 }}
          />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))", gap: 12 }}>
          {products.map((p) => {
            const stok = p.stok[branch];
            const habis = stok <= 0;
            return (
              <Card key={p.id} style={{ padding: 14, opacity: habis ? 0.6 : 1 }}>
                <div className="mono" style={{ fontSize: 10, color: "#8A9490", marginBottom: 4 }}>{p.sku}</div>
                <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 4, minHeight: 36 }}>{p.nama}</div>
                <div style={{ fontSize: 11, color: "#6B7570", marginBottom: 8 }}>{p.kategori} · {stok} {p.satuan} tersedia</div>
                <div className="sgf" style={{ fontSize: 16, fontWeight: 700, color: "#163832", marginBottom: 10 }}>{rupiah(p.harga)}</div>
                <button
                  disabled={habis}
                  onClick={() => addToCart(p)}
                  style={{ width: "100%", background: habis ? "#E9ECEA" : "#163832", color: habis ? "#8A9490" : "#fff", border: "none", borderRadius: 8, padding: "8px 0", fontSize: 13, fontWeight: 600, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}
                >
                  <Plus size={14} /> {habis ? "Stok habis" : "Tambah"}
                </button>
              </Card>
            );
          })}
        </div>
      </div>

      <Card style={{ position: "sticky", top: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
          <ShoppingCart size={17} color="#163832" />
          <span className="sgf" style={{ fontWeight: 700, fontSize: 15 }}>Keranjang Belanja</span>
          <span className="mono" style={{ marginLeft: "auto", fontSize: 11, color: "#8A9490" }}>{branch}</span>
        </div>
        {cartDetailed.length === 0 ? (
          <div style={{ fontSize: 13, color: "#8A9490", padding: "24px 0", textAlign: "center" }}>Keranjang masih kosong.</div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 14 }}>
            {cartDetailed.map((c) => (
              <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 8, borderBottom: "1px solid #EEF2F0", paddingBottom: 10 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{c.produk.nama}</div>
                  <div className="mono" style={{ fontSize: 12, color: "#6B7570" }}>{rupiah(c.produk.harga)} x {c.qty} = {rupiah(c.subtotal)}</div>
                </div>
                <button onClick={() => changeQty(c.id, -1)} style={{ background: "#F5F7F6", border: "1px solid #DDE3E0", borderRadius: 6, width: 24, height: 24, display: "flex", alignItems: "center", justifyContent: "center" }}><Minus size={12} /></button>
                <span className="mono" style={{ fontSize: 13, minWidth: 16, textAlign: "center" }}>{c.qty}</span>
                <button onClick={() => changeQty(c.id, 1)} style={{ background: "#F5F7F6", border: "1px solid #DDE3E0", borderRadius: 6, width: 24, height: 24, display: "flex", alignItems: "center", justifyContent: "center" }}><Plus size={12} /></button>
                <button onClick={() => removeFromCart(c.id)} style={{ background: "none", border: "none", color: "#C1440E" }}><Trash2 size={14} /></button>
              </div>
            ))}
          </div>
        )}

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <span style={{ fontSize: 13, color: "#6B7570" }}>Metode Pembayaran</span>
          <select value={payMethod} onChange={(e) => setPayMethod(e.target.value)} style={{ border: "1px solid #DDE3E0", borderRadius: 6, padding: "5px 8px", fontSize: 13 }}>
            <option>Cash</option>
            <option>QRIS</option>
            <option>Kartu Debit</option>
          </select>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 12, paddingTop: 10, borderTop: "2px solid #163832" }}>
          <span className="sgf" style={{ fontWeight: 600, fontSize: 14 }}>Total</span>
          <span className="sgf" style={{ fontWeight: 700, fontSize: 22, color: "#163832" }}>{rupiah(cartTotal)}</span>
        </div>

        {cartError && (
          <div style={{ background: "#FCEBEB", color: "#791F1F", fontSize: 12, padding: "8px 10px", borderRadius: 8, marginBottom: 10, display: "flex", gap: 6, alignItems: "flex-start" }}>
            <CircleAlert size={14} style={{ flexShrink: 0, marginTop: 1 }} /> {cartError}
          </div>
        )}

        <button
          disabled={cartDetailed.length === 0}
          onClick={checkout}
          style={{ width: "100%", background: cartDetailed.length === 0 ? "#E9ECEA" : "#E3A008", color: cartDetailed.length === 0 ? "#8A9490" : "#163832", border: "none", borderRadius: 8, padding: "12px 0", fontSize: 14, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}
        >
          <Receipt size={16} /> Proses Pembayaran
        </button>
      </Card>
    </div>
  );
}

function ReceiptModal({ order, onClose }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(18,35,31,0.55)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50, padding: 20 }}>
      <div style={{ background: "#fff", borderRadius: 14, padding: "24px 22px", width: 340, maxHeight: "85vh", overflowY: "auto" }} className="mono">
        <div style={{ textAlign: "center", marginBottom: 10 }}>
          <div className="sgf" style={{ fontSize: 15, fontWeight: 700 }}>TokoNusantara</div>
          <div style={{ fontSize: 11, color: "#6B7570" }}>Cabang {order.branch}</div>
        </div>
        <div style={{ borderTop: "1px dashed #B4B2A9", borderBottom: "1px dashed #B4B2A9", padding: "8px 0", margin: "10px 0", fontSize: 11, color: "#6B7570" }}>
          <div>{order.id}</div>
          <div>{order.tanggal}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 12, marginBottom: 10 }}>
          {order.items.map((it, i) => (
            <div key={i}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>{it.nama}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", color: "#6B7570" }}>
                <span>{it.qty} x {rupiah(it.harga)}</span>
                <span>{rupiah(it.subtotal)}</span>
              </div>
            </div>
          ))}
        </div>
        <div style={{ borderTop: "1px dashed #B4B2A9", paddingTop: 8, display: "flex", justifyContent: "space-between", fontSize: 14, fontWeight: 600 }}>
          <span>TOTAL</span>
          <span>{rupiah(order.total)}</span>
        </div>
        <div style={{ fontSize: 11, color: "#6B7570", marginTop: 4 }}>Metode: {order.metode}</div>
        <div style={{ textAlign: "center", fontSize: 11, color: "#6B7570", marginTop: 16 }}>Terima kasih telah berbelanja</div>
        <button onClick={onClose} style={{ width: "100%", marginTop: 16, background: "#163832", color: "#fff", border: "none", borderRadius: 8, padding: "10px 0", fontFamily: "'Inter', sans-serif", fontSize: 13, fontWeight: 600 }}>
          Tutup Struk
        </button>
      </div>
    </div>
  );
}

function ManagerView({ tab, setTab, managerBranch, setManagerBranch, products, ordersForManager, totalPenjualan, jumlahTransaksi, produkTerlaris, updateHarga, toggleAktif, deleteProduct, newProduct, setNewProduct, addProduct }) {
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18, flexWrap: "wrap", gap: 10 }}>
        <div style={{ display: "flex", gap: 4 }}>
          {[
            { key: "dashboard", label: "Dashboard", icon: TrendingUp },
            { key: "laporan", label: "Laporan", icon: ClipboardList },
            { key: "produk", label: "Manajemen Produk", icon: Boxes },
          ].map((t) => (
            <button key={t.key} onClick={() => setTab(t.key)} style={{
              background: tab === t.key ? "#163832" : "#fff", color: tab === t.key ? "#fff" : "#12231F",
              border: "1px solid #DDE3E0", borderRadius: 8, padding: "8px 14px", fontSize: 13, fontWeight: 600,
              display: "flex", alignItems: "center", gap: 6,
            }}>
              <t.icon size={14} /> {t.label}
            </button>
          ))}
        </div>
        <select value={managerBranch} onChange={(e) => setManagerBranch(e.target.value)} style={{ border: "1px solid #DDE3E0", borderRadius: 8, padding: "8px 12px", fontSize: 13, fontWeight: 600, background: "#fff" }}>
          <option>Semua Cabang</option>
          {BRANCHES.map((b) => <option key={b}>{b}</option>)}
        </select>
      </div>

      {tab === "dashboard" && (
        <div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14, marginBottom: 18 }}>
            <Card>
              <div style={{ fontSize: 12, color: "#6B7570", marginBottom: 6 }}>Total Penjualan</div>
              <div className="sgf" style={{ fontSize: 24, fontWeight: 700, color: "#163832" }}>{rupiah(totalPenjualan)}</div>
            </Card>
            <Card>
              <div style={{ fontSize: 12, color: "#6B7570", marginBottom: 6 }}>Jumlah Transaksi</div>
              <div className="sgf" style={{ fontSize: 24, fontWeight: 700, color: "#163832" }}>{jumlahTransaksi}</div>
            </Card>
            <Card>
              <div style={{ fontSize: 12, color: "#6B7570", marginBottom: 6 }}>Cakupan</div>
              <div className="sgf" style={{ fontSize: 24, fontWeight: 700, color: "#163832" }}>{managerBranch}</div>
            </Card>
          </div>
          <Card>
            <div className="sgf" style={{ fontWeight: 700, fontSize: 14, marginBottom: 12 }}>Produk Terlaris</div>
            {produkTerlaris.length === 0 ? (
              <div style={{ fontSize: 13, color: "#8A9490" }}>Belum ada transaksi.</div>
            ) : produkTerlaris.map(([nama, qty], i) => (
              <div key={nama} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0", borderBottom: i < produkTerlaris.length - 1 ? "1px solid #EEF2F0" : "none" }}>
                <span className="mono" style={{ fontSize: 12, color: "#8A9490", width: 18 }}>#{i + 1}</span>
                <span style={{ flex: 1, fontSize: 13, fontWeight: 600 }}>{nama}</span>
                <span className="mono" style={{ fontSize: 12, color: "#163832", fontWeight: 600 }}>{qty} terjual</span>
              </div>
            ))}
          </Card>
        </div>
      )}

      {tab === "laporan" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <Card>
            <div className="sgf" style={{ fontWeight: 700, fontSize: 14, marginBottom: 12 }}>Laporan Penjualan</div>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
                <thead>
                  <tr style={{ textAlign: "left", color: "#6B7570", borderBottom: "1px solid #DDE3E0" }}>
                    <th style={{ padding: "6px 8px" }}>ID Transaksi</th><th>Cabang</th><th>Tanggal</th><th>Metode</th><th style={{ textAlign: "right" }}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {ordersForManager.length === 0 ? (
                    <tr><td colSpan={5} style={{ padding: 14, textAlign: "center", color: "#8A9490" }}>Belum ada transaksi.</td></tr>
                  ) : ordersForManager.map((o) => (
                    <tr key={o.id} style={{ borderBottom: "1px solid #EEF2F0" }}>
                      <td className="mono" style={{ padding: "8px" }}>{o.id}</td>
                      <td style={{ padding: "8px" }}>{o.branch}</td>
                      <td style={{ padding: "8px" }}>{o.tanggal}</td>
                      <td style={{ padding: "8px" }}>{o.metode}</td>
                      <td className="mono" style={{ padding: "8px", textAlign: "right", fontWeight: 600 }}>{rupiah(o.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card>
            <div className="sgf" style={{ fontWeight: 700, fontSize: 14, marginBottom: 12 }}>Laporan Stok per Cabang</div>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
                <thead>
                  <tr style={{ textAlign: "left", color: "#6B7570", borderBottom: "1px solid #DDE3E0" }}>
                    <th style={{ padding: "6px 8px" }}>Produk</th>
                    {BRANCHES.map((b) => <th key={b} style={{ textAlign: "right" }}>{b}</th>)}
                    <th style={{ textAlign: "right" }}>Min. Stok</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p.id} style={{ borderBottom: "1px solid #EEF2F0" }}>
                      <td style={{ padding: "8px" }}>{p.nama}</td>
                      {BRANCHES.map((b) => {
                        const low = p.stok[b] <= p.minStok;
                        return (
                          <td key={b} className="mono" style={{ padding: "8px", textAlign: "right", color: low ? "#A32D2D" : "#12231F", fontWeight: low ? 700 : 400 }}>{p.stok[b]}</td>
                        );
                      })}
                      <td className="mono" style={{ padding: "8px", textAlign: "right", color: "#8A9490" }}>{p.minStok}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {tab === "produk" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <Card>
            <div className="sgf" style={{ fontWeight: 700, fontSize: 14, marginBottom: 12 }}>Tambah Produk Baru</div>
            <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr auto", gap: 8, alignItems: "center" }}>
              <input placeholder="Nama produk" value={newProduct.nama} onChange={(e) => setNewProduct({ ...newProduct, nama: e.target.value })} style={{ padding: 8, border: "1px solid #DDE3E0", borderRadius: 6, fontSize: 13 }} />
              <input placeholder="Kategori" value={newProduct.kategori} onChange={(e) => setNewProduct({ ...newProduct, kategori: e.target.value })} style={{ padding: 8, border: "1px solid #DDE3E0", borderRadius: 6, fontSize: 13 }} />
              <input placeholder="Harga" type="number" value={newProduct.harga} onChange={(e) => setNewProduct({ ...newProduct, harga: e.target.value })} style={{ padding: 8, border: "1px solid #DDE3E0", borderRadius: 6, fontSize: 13 }} />
              <input placeholder="Satuan" value={newProduct.satuan} onChange={(e) => setNewProduct({ ...newProduct, satuan: e.target.value })} style={{ padding: 8, border: "1px solid #DDE3E0", borderRadius: 6, fontSize: 13 }} />
              <button onClick={addProduct} style={{ background: "#163832", color: "#fff", border: "none", borderRadius: 6, padding: "8px 14px", fontSize: 13, fontWeight: 600, display: "flex", alignItems: "center", gap: 5 }}><Plus size={14} />Tambah</button>
            </div>
          </Card>

          <Card>
            <div className="sgf" style={{ fontWeight: 700, fontSize: 14, marginBottom: 12 }}>Daftar Produk</div>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
                <thead>
                  <tr style={{ textAlign: "left", color: "#6B7570", borderBottom: "1px solid #DDE3E0" }}>
                    <th style={{ padding: "6px 8px" }}>Produk</th><th>Kategori</th><th>Harga</th><th>Status</th><th></th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p.id} style={{ borderBottom: "1px solid #EEF2F0" }}>
                      <td style={{ padding: "8px" }}>{p.nama}</td>
                      <td style={{ padding: "8px" }}>{p.kategori}</td>
                      <td style={{ padding: "8px" }}>
                        <input type="number" value={p.harga} onChange={(e) => updateHarga(p.id, e.target.value)} className="mono" style={{ width: 90, padding: 5, border: "1px solid #DDE3E0", borderRadius: 5, fontSize: 12 }} />
                      </td>
                      <td style={{ padding: "8px" }}>
                        <button onClick={() => toggleAktif(p.id)} style={{ fontSize: 11, fontWeight: 600, padding: "3px 8px", borderRadius: 12, border: "none", background: p.aktif ? "#EAF3DE" : "#F1EFE8", color: p.aktif ? "#27500A" : "#5F5E5A" }}>
                          {p.aktif ? "Aktif" : "Nonaktif"}
                        </button>
                      </td>
                      <td style={{ padding: "8px" }}>
                        <button onClick={() => deleteProduct(p.id)} style={{ background: "none", border: "none", color: "#C1440E" }}><Trash2 size={14} /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

function GudangView({ tab, setTab, branch, products, restockQty, setRestockQty, doRestock, damageQty, setDamageQty, damageReason, setDamageReason, doDamage, lowStockAtBranch, damageLog }) {
  return (
    <div>
      <div style={{ display: "flex", gap: 4, marginBottom: 18, flexWrap: "wrap" }}>
        {[
          { key: "stok", label: "Manajemen Stok", icon: PackagePlus },
          { key: "inventaris", label: "Pengecekan Inventaris", icon: ClipboardList },
          { key: "notifikasi", label: `Notifikasi Stok Minimum${lowStockAtBranch.length ? ` (${lowStockAtBranch.length})` : ""}`, icon: AlertTriangle },
        ].map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)} style={{
            background: tab === t.key ? "#163832" : "#fff", color: tab === t.key ? "#fff" : "#12231F",
            border: "1px solid #DDE3E0", borderRadius: 8, padding: "8px 14px", fontSize: 13, fontWeight: 600,
            display: "flex", alignItems: "center", gap: 6,
          }}>
            <t.icon size={14} /> {t.label}
          </button>
        ))}
      </div>

      {tab === "stok" && (
        <Card>
          <div className="sgf" style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>Input Barang Masuk — Gudang {branch}</div>
          <div style={{ fontSize: 12, color: "#6B7570", marginBottom: 12 }}>Tambahkan jumlah barang yang baru diterima ke stok cabang ini.</div>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
              <thead>
                <tr style={{ textAlign: "left", color: "#6B7570", borderBottom: "1px solid #DDE3E0" }}>
                  <th style={{ padding: "6px 8px" }}>Produk</th><th style={{ textAlign: "right" }}>Stok Saat Ini</th><th>Jumlah Masuk</th><th></th>
                </tr>
              </thead>
              <tbody>
                {products.filter((p) => p.aktif).map((p) => (
                  <tr key={p.id} style={{ borderBottom: "1px solid #EEF2F0" }}>
                    <td style={{ padding: "8px" }}>{p.nama}</td>
                    <td className="mono" style={{ padding: "8px", textAlign: "right" }}>{p.stok[branch]} {p.satuan}</td>
                    <td style={{ padding: "8px" }}>
                      <input type="number" placeholder="0" value={restockQty[p.id] || ""} onChange={(e) => setRestockQty((prev) => ({ ...prev, [p.id]: e.target.value }))} style={{ width: 80, padding: 6, border: "1px solid #DDE3E0", borderRadius: 5, fontSize: 12 }} />
                    </td>
                    <td style={{ padding: "8px" }}>
                      <button onClick={() => doRestock(p.id)} style={{ background: "#EAF3DE", color: "#27500A", border: "none", borderRadius: 6, padding: "6px 10px", fontSize: 12, fontWeight: 600, display: "flex", alignItems: "center", gap: 5 }}><PackagePlus size={13} />Tambah stok</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === "inventaris" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <Card>
            <div className="sgf" style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>Pengecekan Inventaris — Gudang {branch}</div>
            <div style={{ fontSize: 12, color: "#6B7570", marginBottom: 12 }}>Tandai barang yang rusak atau hilang; stok akan berkurang otomatis.</div>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
                <thead>
                  <tr style={{ textAlign: "left", color: "#6B7570", borderBottom: "1px solid #DDE3E0" }}>
                    <th style={{ padding: "6px 8px" }}>Produk</th><th style={{ textAlign: "right" }}>Stok</th><th>Qty Rusak/Hilang</th><th>Alasan</th><th></th>
                  </tr>
                </thead>
                <tbody>
                  {products.filter((p) => p.aktif).map((p) => (
                    <tr key={p.id} style={{ borderBottom: "1px solid #EEF2F0" }}>
                      <td style={{ padding: "8px" }}>{p.nama}</td>
                      <td className="mono" style={{ padding: "8px", textAlign: "right" }}>{p.stok[branch]}</td>
                      <td style={{ padding: "8px" }}>
                        <input type="number" placeholder="0" value={damageQty[p.id] || ""} onChange={(e) => setDamageQty((prev) => ({ ...prev, [p.id]: e.target.value }))} style={{ width: 70, padding: 6, border: "1px solid #DDE3E0", borderRadius: 5, fontSize: 12 }} />
                      </td>
                      <td style={{ padding: "8px" }}>
                        <input placeholder="cth: kemasan rusak" value={damageReason[p.id] || ""} onChange={(e) => setDamageReason((prev) => ({ ...prev, [p.id]: e.target.value }))} style={{ width: 140, padding: 6, border: "1px solid #DDE3E0", borderRadius: 5, fontSize: 12 }} />
                      </td>
                      <td style={{ padding: "8px" }}>
                        <button onClick={() => doDamage(p.id)} style={{ background: "#FCEBEB", color: "#791F1F", border: "none", borderRadius: 6, padding: "6px 10px", fontSize: 12, fontWeight: 600, display: "flex", alignItems: "center", gap: 5 }}><PackageMinus size={13} />Catat</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
          <Card>
            <div className="sgf" style={{ fontWeight: 700, fontSize: 14, marginBottom: 12 }}>Riwayat Rusak / Hilang</div>
            {damageLog.length === 0 ? (
              <div style={{ fontSize: 13, color: "#8A9490" }}>Belum ada catatan.</div>
            ) : damageLog.map((d) => (
              <div key={d.id} style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, padding: "7px 0", borderBottom: "1px solid #EEF2F0" }}>
                <span>{d.produk} <span style={{ color: "#8A9490" }}>({d.branch})</span></span>
                <span className="mono" style={{ color: "#A32D2D" }}>-{d.qty}</span>
                <span style={{ color: "#8A9490" }}>{d.alasan}</span>
              </div>
            ))}
          </Card>
        </div>
      )}

      {tab === "notifikasi" && (
        <Card>
          <div className="sgf" style={{ fontWeight: 700, fontSize: 14, marginBottom: 12 }}>Peringatan Stok Minimum — Gudang {branch}</div>
          {lowStockAtBranch.length === 0 ? (
            <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#27500A", background: "#EAF3DE", padding: 12, borderRadius: 8 }}>
              <Check size={16} /> Semua stok di atas ambang batas minimum.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {lowStockAtBranch.map((p) => (
                <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 10, background: p.stok[branch] === 0 ? "#FCEBEB" : "#FAEEDA", padding: "10px 12px", borderRadius: 8 }}>
                  <AlertTriangle size={15} color={p.stok[branch] === 0 ? "#791F1F" : "#854F0B"} />
                  <span style={{ fontSize: 13, fontWeight: 600, flex: 1 }}>{p.nama}</span>
                  <span className="mono" style={{ fontSize: 12, color: p.stok[branch] === 0 ? "#791F1F" : "#854F0B" }}>
                    {p.stok[branch]} / min {p.minStok} {p.satuan}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

function ArchitecturePanel({ products, ordersByBranch }) {
  return (
    <div>
      <Card style={{ marginBottom: 18 }}>
        <div className="sgf" style={{ fontWeight: 700, fontSize: 16, marginBottom: 4 }}>Arsitektur Sistem Terdistribusi</div>
        <div style={{ fontSize: 13, color: "#6B7570", marginBottom: 20 }}>
          Katalog produk direplikasi ke semua cabang (Global Conceptual Schema), sedangkan data transaksi difragmentasi
          secara horizontal per cabang — konsisten dengan strategi alokasi data pada rancangan sistem.
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr auto 1fr", alignItems: "center", gap: 16, marginBottom: 24 }}>
          <div />
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
            <div style={{ width: 150, background: "#163832", color: "#fff", borderRadius: 10, padding: "12px 16px", textAlign: "center" }}>
              <Boxes size={18} style={{ marginBottom: 4 }} />
              <div className="sgf" style={{ fontSize: 12.5, fontWeight: 700 }}>Katalog Produk</div>
              <div style={{ fontSize: 10.5, opacity: 0.75 }}>Direplikasi (global)</div>
            </div>
          </div>
          <div />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14 }}>
          {BRANCHES.map((b, i) => {
            const orders = ordersByBranch[b] || [];
            const colors = ["#378ADD", "#D85A30", "#639922"];
            return (
              <div key={b} style={{ border: "1px solid #DDE3E0", borderRadius: 10, padding: 14, position: "relative" }}>
                <div style={{ position: "absolute", top: -8, left: "50%", transform: "translateX(-50%)", width: 3, height: 24, background: "#B4B2A9" }} />
                <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
                  <span className="pulse" style={{ width: 8, height: 8, borderRadius: "50%", background: colors[i] }} />
                  <span className="sgf" style={{ fontWeight: 700, fontSize: 13 }}>DB_{b.toUpperCase()}</span>
                </div>
                <div style={{ fontSize: 11.5, color: "#6B7570", marginBottom: 8 }}>Server Toko {b}</div>
                <div style={{ fontSize: 11.5, display: "flex", flexDirection: "column", gap: 4 }}>
                  <div className="mono" style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ fontFamily: "'Inter', sans-serif", color: "#6B7570" }}>Transaksi lokal</span><span>{orders.length}</span>
                  </div>
                  <div className="mono" style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ fontFamily: "'Inter', sans-serif", color: "#6B7570" }}>Total stok SKU</span>
                    <span>{products.reduce((s, p) => s + p.stok[b], 0)}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 18 }}>
        <Card>
          <div className="sgf" style={{ fontWeight: 700, fontSize: 14, marginBottom: 10 }}>Fragmentasi Horizontal</div>
          <div style={{ fontSize: 12.5, color: "#6B7570", lineHeight: 1.6 }}>
            Data penjualan dipecah berdasarkan lokasi cabang (kota_cabang) sehingga tiap cabang hanya mengakses data
            transaksinya sendiri — mengurangi akses lintas wilayah dan mempercepat query kasir.
          </div>
        </Card>
        <Card>
          <div className="sgf" style={{ fontWeight: 700, fontSize: 14, marginBottom: 10 }}>Replikasi Selektif</div>
          <div style={{ fontSize: 12.5, color: "#6B7570", lineHeight: 1.6 }}>
            Data Produk direplikasi penuh ke semua cabang agar katalog selalu tersedia, sementara data Customer dan
            Transaksi tetap disimpan lokal untuk keamanan dan efisiensi jaringan.
          </div>
        </Card>
      </div>
    </div>
  );
}