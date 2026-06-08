import React, { useEffect, useState } from 'react'

const API = 'http://localhost:5200/api'

export default function App(){
  const [produk, setProduk] = useState([])
  const [editing, setEditing] = useState(null)
  const [loading, setLoading] = useState(false)
  const [nota, setNota] = useState('')
  const [cart, setCart] = useState([])
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize] = useState(5)
  const [notify, setNotify] = useState(null)

  function addToCart(prod, qty){
    if(!prod || qty<=0) return;
    const existing = cart.find(c=>c.produk_id===prod.produk_id)
    let next;
    if(existing){
      next = cart.map(c=> c.produk_id===prod.produk_id ? {...c, jumlah: c.jumlah + qty} : c)
    } else {
      next = [...cart, { produk_id: prod.produk_id, nama_produk: prod.nama_produk, harga_jual: prod.harga_jual, jumlah: qty }]
    }
    setCart(next)
  }

  function removeFromCart(produk_id){
    setCart(cart.filter(c=>c.produk_id!==produk_id))
  }

  useEffect(()=>{ loadProduk() }, [])

  async function loadProduk(){
    setLoading(true)
    const res = await fetch(`${API}/produk/search?q=${encodeURIComponent(q)}&page=${page}&pageSize=${pageSize}`)
    const json = await res.json()
    setProduk(json.Results || [])
    if(json.Meta) {
      setNotify(prev => prev); // keep notify
      // store total in notify object to display (reuse notify state)
      setTimeout(()=>{},0);
    }
    setLoading(false)
  }

  async function saveProduk(e){
    e && e.preventDefault();
    const form = editing || {};
    // validation
    if(!form.nama_produk || !form.kode_produk){ setNotify({ type:'error', text:'Nama dan kode wajib diisi' }); return }
    if(Number(form.harga_jual) < 0 || Number(form.stok) < 0){ setNotify({ type:'error', text:'Harga dan stok tidak boleh negatif' }); return }
    const payload = { produk_id: form.produk_id, nama_produk: form.nama_produk, kode_produk: form.kode_produk, harga_jual: Number(form.harga_jual)||0, stok: Number(form.stok)||0 };
    if(editing && editing.produk_id){
      await fetch(`${API}/produk/update`, { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(payload) })
    } else {
      await fetch(`${API}/produk/save`, { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(payload) })
    }
    setEditing(null)
    loadProduk()
    setNotify({ type:'success', text: 'Produk tersimpan' })
  }

  function startCreate(){ setEditing({ nama_produk:'', kode_produk:'', harga_jual:0, stok:0 }) }

  function startEdit(p){ setEditing({ ...p }) }

  async function deleteProduk(id){
    if(!confirm('Hapus produk?')) return;
    await fetch(`${API}/produk/delete`, { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ produk_id: id }) })
    loadProduk()
    setNotify({ type:'success', text: 'Produk dihapus' })
  }

  function doSearch(v){ setQ(v); setPage(1); }
  function nextPage(){ setPage(p=>p+1) }
  function prevPage(){ setPage(p=>Math.max(1,p-1)) }

  async function createSale(){
    if(cart.length===0){ alert('Cart kosong'); return }
    const body = { nota: nota || 'N' + Date.now(), pengguna_id: 'u1', item_jual: cart.map(c=>({ produk_id: c.produk_id, jumlah: c.jumlah, harga_jual: c.harga_jual })) }
    const res = await fetch(`${API}/jual_produk/save`, { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(body) })
    const json = await res.json()
    alert('Nota dibuat: ' + (json.Results && json.Results.nota))
    setCart([])
    loadProduk()
  }

  return (
    <div style={{padding:20}}>
      <h1>OpenRetail Clone (React)</h1>
      <div style={{marginBottom:10}}>
        <button onClick={loadProduk}>Refresh Produk</button>
        <input placeholder="Nomor Nota" value={nota} onChange={e=>setNota(e.target.value)} style={{marginLeft:10}} />
        <button onClick={createSale} style={{marginLeft:6}}>Buat Nota</button>
      </div>
      {notify && <div style={{padding:8,background: notify.type==='error'?'#fdd':'#dfd',marginBottom:8}}>{notify.text}</div>}
      <div style={{marginBottom:8}}>
        <input placeholder="Cari produk..." value={q} onChange={e=>doSearch(e.target.value)} />
      </div>
      {loading ? <div>Loading...</div> : (
        <div style={{display:'flex',gap:20}}>
          <div style={{flex:1}}>
            <h3>Produk</h3>
            <div style={{marginBottom:10}}><button onClick={startCreate}>Tambah Produk</button></div>
            <table className="table">
              <thead><tr><th>Kode</th><th>Nama</th><th>Harga</th><th>Stok</th><th></th></tr></thead>
              <tbody>
                {produk.map(p=> (
                  <ProdukRow key={p.produk_id} p={p} onAdd={addToCart} onEdit={startEdit} onDelete={deleteProduk} />
                ))}
              </tbody>
            </table>
            <div style={{marginTop:8}}>
              <button onClick={prevPage}>Prev</button>
              <span style={{margin:'0 8px'}}>Page {page}</span>
              <button onClick={nextPage}>Next</button>
              <span style={{marginLeft:12}}>Per page: {pageSize}</span>
            </div>
          </div>
          <div style={{width:360}}>
            {editing ? (
              <div style={{marginBottom:12,border:'1px solid #ddd',padding:8}}>
                <h3>{editing.produk_id ? 'Edit Produk' : 'Tambah Produk'}</h3>
                <form onSubmit={saveProduk}>
                  <div><label>Nama</label><br /><input value={editing.nama_produk||''} onChange={e=>setEditing({...editing, nama_produk: e.target.value})} /></div>
                  <div><label>Kode</label><br /><input value={editing.kode_produk||''} onChange={e=>setEditing({...editing, kode_produk: e.target.value})} /></div>
                  <div><label>Harga</label><br /><input type="number" value={editing.harga_jual||0} onChange={e=>setEditing({...editing, harga_jual: Number(e.target.value)})} /></div>
                  <div><label>Stok</label><br /><input type="number" value={editing.stok||0} onChange={e=>setEditing({...editing, stok: Number(e.target.value)})} /></div>
                  <div style={{marginTop:8}}>
                    <button type="submit">Simpan</button>
                    <button type="button" onClick={()=>setEditing(null)} style={{marginLeft:8}}>Batal</button>
                  </div>
                </form>
              </div>
            ) : <h3>Cart</h3>}
            <table className="table">
              <thead><tr><th>Nama</th><th>Qty</th><th>Harga</th><th></th></tr></thead>
              <tbody>
                {cart.map(c=> (
                  <tr key={c.produk_id}><td>{c.nama_produk}</td><td>{c.jumlah}</td><td>{c.harga_jual}</td><td><button onClick={()=>removeFromCart(c.produk_id)}>Hapus</button></td></tr>
                ))}
              </tbody>
            </table>
            <div style={{marginTop:10}}>
              <button onClick={createSale}>Submit Nota</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function ProdukRow({p,onAdd,onEdit,onDelete}){
  const [qty,setQty] = React.useState(1)
  return (
    <tr>
      <td>{p.kode_produk}</td>
      <td>{p.nama_produk}</td>
      <td>{p.harga_jual}</td>
      <td>{p.stok}</td>
      <td><input type="number" value={qty} min={1} onChange={e=>setQty(Number(e.target.value))} style={{width:60}} /> <button onClick={()=>onAdd(p,qty)}>Add</button>
      <button style={{marginLeft:6}} onClick={()=>onEdit(p)}>Edit</button>
      <button style={{marginLeft:6}} onClick={()=>onDelete(p.produk_id)}>Delete</button>
      </td>
    </tr>
  )
}
