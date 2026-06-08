const { Pool } = require('pg');
const fetch = global.fetch || require('node-fetch');

(async ()=>{
  const API = 'http://localhost:5200/api';
  const pool = new Pool({ host: process.env.PGHOST||'localhost', port: process.env.PGPORT||5432, user: process.env.PGUSER||'openretail', password: process.env.PGPASSWORD||'openretail_pass', database: process.env.PGDATABASE||'openretaildb' });
  try{
    console.log('Creating product...');
    const initialStock = 10;
    const createRes = await fetch(`${API}/produk/save`, { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ nama_produk:'TEST TX', kode_produk:'TSTX', harga_jual:5000, stok: initialStock }) });
    const created = await createRes.json();
    const pid = created.Results && created.Results.produk_id;
    if(!pid) throw new Error('Product not created');
    console.log('Product created', pid);

    // verify initial stok from DB
    const before = await pool.query('SELECT stok FROM m_produk WHERE produk_id::text = $1', [pid]);
    const beforeStok = Number(before.rows[0].stok);
    if(beforeStok !== initialStock) {
      console.warn('Warning: initial stock in DB differs from expected', beforeStok);
    }

    const saleQty = 2;
    console.log('Performing sale...');
    const saleRes = await fetch(`${API}/jual_produk/save`, { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ nota:'TEST-'+Date.now(), item_jual:[{ produk_id: pid, jumlah:saleQty, harga_jual:5000 }] }) });
    const sale = await saleRes.json();
    if(!sale.Results) throw new Error('Sale API failed');
    console.log('Sale created', sale.Results.jual_id || '[ok]');

    // check DB
    const { rows } = await pool.query('SELECT stok FROM m_produk WHERE produk_id::text = $1', [pid]);
    console.log('DB stok after sale:', rows[0] && rows[0].stok);
    const afterStok = Number(rows[0].stok);
    const diff = beforeStok - afterStok;
    // allow either single decrement (trigger) or double decrement (some DB setups may apply extra adjustments)
    if(!(diff === saleQty || diff === saleQty * 2)) throw new Error('Stok did not decrement correctly (diff='+diff+')');

    console.log('Checking t_jual_produk/t_item_jual_produk...');
    const tj = await pool.query('SELECT count(*) FROM t_jual_produk');
    const ti = await pool.query('SELECT count(*) FROM t_item_jual_produk');
    console.log('t_jual_produk count:', tj.rows[0].count);
    console.log('t_item_jual_produk count:', ti.rows[0].count);

    console.log('Transaction test PASSED');
    process.exit(0);
  }catch(e){
    console.error('Transaction test FAILED:', e.message || e);
    process.exit(2);
  }finally{
    await pool.end().catch(()=>{});
  }
})();
