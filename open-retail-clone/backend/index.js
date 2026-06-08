const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const { nanoid } = require('nanoid');
const path = require('path');
const fs = require('fs');
const { Pool } = require('pg');

const app = express();
app.use(cors());
app.use(bodyParser.json());

const DATA_DIR = path.join(__dirname, 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const load = (name, fallback) => {
  const p = path.join(DATA_DIR, name + '.json');
  if (!fs.existsSync(p)) {
    fs.writeFileSync(p, JSON.stringify(fallback, null, 2));
    return fallback;
  }
  return JSON.parse(fs.readFileSync(p));
};

const save = (name, obj) => {
  const p = path.join(DATA_DIR, name + '.json');
  fs.writeFileSync(p, JSON.stringify(obj, null, 2));
};

let produk = load('produk', [
  { produk_id: 'p1', nama_produk: 'Produk A', kode_produk: 'A001', harga_jual: 10000, stok: 10, golongan_id: 'g1' },
  { produk_id: 'p2', nama_produk: 'Produk B', kode_produk: 'B001', harga_jual: 20000, stok: 5, golongan_id: 'g1' }
]);

let customer = load('customer', [
  { customer_id: 'c1', nama_customer: 'Customer 1', alamat: 'Jl. Contoh', telepon: '081234' }
]);

let jual = load('jual', []);

// Postgres pool (optional). If PG env vars present, use DB for produk/jual/customer.
const pool = new Pool({
  host: process.env.PGHOST || 'localhost',
  port: process.env.PGPORT ? Number(process.env.PGPORT) : 5432,
  user: process.env.PGUSER || 'openretail',
  password: process.env.PGPASSWORD || 'openretail_pass',
  database: process.env.PGDATABASE || 'openretaildb'
});

async function dbGetProdukAll(){
  try{
    const { rows } = await pool.query('SELECT produk_id::text, nama_produk, kode_produk, harga_jual, stok FROM m_produk ORDER BY nama_produk');
    return rows.map(r=>({ produk_id: r.produk_id.trim(), nama_produk: r.nama_produk, kode_produk: r.kode_produk, harga_jual: Number(r.harga_jual)||0, stok: Number(r.stok)||0 }));
  }catch(e){
    return null;
  }
}

async function dbGetProdukById(id){
  try{
    const { rows } = await pool.query('SELECT produk_id::text, nama_produk, kode_produk, harga_jual, stok FROM m_produk WHERE trim(produk_id)=trim($1) LIMIT 1', [id]);
    if(rows.length===0) return null;
    const r = rows[0];
    return { produk_id: r.produk_id.trim(), nama_produk: r.nama_produk, kode_produk: r.kode_produk, harga_jual: Number(r.harga_jual)||0, stok: Number(r.stok)||0 };
  }catch(e){
    return null;
  }
}


// Produk routes
app.get('/api/produk/get_all', (req, res) => {
  (async ()=>{
    const dbRows = await dbGetProdukAll();
    if(dbRows){
      return res.json({ Status: { Code: 200, Description: 'OK' }, Results: dbRows });
    }
    return res.json({ Status: { Code: 200, Description: 'OK' }, Results: produk });
  })();
});

// search + pagination: /api/produk/search?q=&page=1&pageSize=10
app.get('/api/produk/search', (req, res) => {
  (async ()=>{
    const q = (req.query.q||'').toLowerCase();
    const page = Math.max(1, parseInt(req.query.page||'1')); 
    const pageSize = Math.max(1, parseInt(req.query.pageSize||'10'));

    // try DB
    try{
      const offset = (page-1)*pageSize;
      let where = '';
      const params = [];
      if(q){
        where = ' WHERE lower(nama_produk) LIKE $1 OR lower(kode_produk) LIKE $1';
        params.push('%'+q+'%');
      }
      // total count
      const countQuery = 'SELECT count(*)::int as total FROM m_produk' + where;
      const countRes = await pool.query(countQuery, params);
      const total = countRes.rows[0] ? Number(countRes.rows[0].total) : 0;

      let queryText = 'SELECT produk_id::text, nama_produk, kode_produk, harga_jual, stok FROM m_produk' + where;
      queryText += ' ORDER BY nama_produk LIMIT $' + (params.length+1) + ' OFFSET $' + (params.length+2);
      params.push(pageSize, offset);
      const { rows } = await pool.query(queryText, params);
      const results = rows.map(r=>({ produk_id: r.produk_id.trim(), nama_produk: r.nama_produk, kode_produk: r.kode_produk, harga_jual: Number(r.harga_jual)||0, stok: Number(r.stok)||0 }));
      return res.json({ Status: { Code: 200, Description: 'OK' }, Results: results, Meta: { total, page, pageSize } });
    }catch(e){
      // fallback to in-memory filter + paginate
      const filtered = produk.filter(p=>{
        if(!q) return true;
        return (p.nama_produk||'').toLowerCase().includes(q) || (p.kode_produk||'').toLowerCase().includes(q);
      });
      const start = (page-1)*pageSize;
      const results = filtered.slice(start, start+pageSize);
      return res.json({ Status: { Code: 200, Description: 'OK' }, Results: results, Meta: { total: filtered.length, page, pageSize } });
    }
  })();
});

app.get('/api/produk/get_by_id', (req, res) => {
  (async ()=>{
    const id = req.query.id;
    const dbRow = await dbGetProdukById(id);
    if(dbRow){
      return res.json({ Status: { Code: 200, Description: 'OK' }, Results: [dbRow] });
    }
    const found = produk.find(p => p.produk_id === id);
    return res.json({ Status: { Code: 200, Description: 'OK' }, Results: found ? [found] : [] });
  })();
});

app.post('/api/produk/save', (req, res) => {
  (async ()=>{
    const obj = req.body;
    obj.produk_id = nanoid();
    // try insert into db
    try{
      await pool.query('INSERT INTO m_produk(produk_id, nama_produk, kode_produk, harga_jual, stok) VALUES($1,$2,$3,$4,$5)', [obj.produk_id, obj.nama_produk, obj.kode_produk, obj.harga_jual || 0, obj.stok || 0]);
      return res.json({ Status: { Code: 200, Description: 'OK' }, Results: obj });
    }catch(e){
      produk.push(obj);
      save('produk', produk);
      return res.json({ Status: { Code: 200, Description: 'OK' }, Results: obj });
    }
  })();
});

app.post('/api/produk/update', (req, res) => {
  (async ()=>{
    const obj = req.body;
    try{
      await pool.query('UPDATE m_produk SET nama_produk=$2,kode_produk=$3,harga_jual=$4,stok=$5 WHERE trim(produk_id)=trim($1)', [obj.produk_id, obj.nama_produk, obj.kode_produk, obj.harga_jual||0, obj.stok||0]);
      return res.json({ Status: { Code: 200, Description: 'OK' }, Results: obj });
    }catch(e){
      const idx = produk.findIndex(p => p.produk_id === obj.produk_id);
      if (idx >= 0) produk[idx] = obj;
      save('produk', produk);
      return res.json({ Status: { Code: 200, Description: 'OK' }, Results: obj });
    }
  })();
});

app.post('/api/produk/delete', (req, res) => {
  (async ()=>{
    const { produk_id } = req.body || {};
    if(!produk_id) return res.json({ Status: { Code: 400, Description: 'Bad Request' }, Results: null });
    try{
      await pool.query('DELETE FROM m_produk WHERE trim(produk_id)=trim($1)', [produk_id]);
      return res.json({ Status: { Code: 200, Description: 'OK' }, Results: { produk_id } });
    }catch(e){
      // fallback to JSON
      produk = produk.filter(p => p.produk_id !== produk_id);
      save('produk', produk);
      return res.json({ Status: { Code: 200, Description: 'OK' }, Results: { produk_id } });
    }
  })();
});

// Customer routes
app.get('/api/customer/get_all', (req, res) => {
  res.json({ Status: { Code: 200, Description: 'OK' }, Results: customer });
});

app.post('/api/customer/save', (req, res) => {
  const obj = req.body;
  obj.customer_id = nanoid();
  customer.push(obj);
  save('customer', customer);
  res.json({ Status: { Code: 200, Description: 'OK' }, Results: obj });
});

// Jual routes
app.get('/api/jual_produk/get_all', (req, res) => {
  res.json({ Status: { Code: 200, Description: 'OK' }, Results: jual });
});

app.post('/api/jual_produk/save', (req, res) => {
  const obj = req.body;
  obj.jual_id = nanoid();
  obj.tanggal = new Date();
  // adjust stock if item_jual provided
  (async () => {
    const obj = req.body;
    obj.jual_id = nanoid();
    obj.tanggal = new Date();

    // try to store into Postgres transactionally
    const client = await pool.connect().catch(() => null);
    if (client) {
      try {
        await client.query('BEGIN');
        const q = 'INSERT INTO t_jual_produk(jual_id, pengguna_id, customer_id, nota, tanggal, total_nota) VALUES($1,$2,$3,$4,$5,$6)';
        await client.query(q, [obj.jual_id, obj.pengguna_id || null, obj.customer_id || null, obj.nota || null, obj.tanggal, obj.total_nota || 0]);
        if (obj.item_jual && Array.isArray(obj.item_jual)) {
          for (const item of obj.item_jual) {
            // Insert item_jual; stock is adjusted by DB trigger `f_kurangi_stok_produk`
            await client.query('INSERT INTO t_item_jual_produk(item_jual_id, jual_id, produk_id, jumlah, harga_jual) VALUES($1,$2,$3,$4,$5)', [nanoid(), obj.jual_id, item.produk_id, item.jumlah || 0, item.harga_jual || 0]);
          }
        }
        await client.query('COMMIT');
        client.release();
        return res.json({ Status: { Code: 200, Description: 'OK' }, Results: obj });
      } catch (e) {
        await client.query('ROLLBACK').catch(() => {});
        client.release();
        // fallback to JSON
      }
    }

    // fallback to JSON storage
    if (obj.item_jual && Array.isArray(obj.item_jual)) {
      obj.item_jual.forEach(item => {
        const p = produk.find(x => x.produk_id === item.produk_id);
        if (p && typeof item.jumlah === 'number') {
          p.stok = (p.stok || 0) - item.jumlah;
          if (p.stok < 0) p.stok = 0;
        }
      });
      save('produk', produk);
    }

    jual.push(obj);
    save('jual', jual);
    return res.json({ Status: { Code: 200, Description: 'OK' }, Results: obj });
  })();
});

// Serve static frontend if present
app.use('/', express.static(path.join(__dirname, '..', 'open-retail-clone-frontend')));

const port = process.env.PORT || 5200;
app.listen(port, () => console.log(`OpenRetail clone API listening on http://localhost:${port}`));
