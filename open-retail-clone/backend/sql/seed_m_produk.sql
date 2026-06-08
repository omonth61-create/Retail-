BEGIN;
-- Seed 5 sample products for testing
INSERT INTO m_produk (produk_id, nama_produk, satuan, stok, harga_beli, harga_jual, kode_produk, golongan_id, minimal_stok, stok_gudang, minimal_stok_gudang, diskon, persentase_keuntungan, is_aktif, last_update)
VALUES
-- product 1
('11111111-1111-1111-1111-111111111111', 'Beras Premium 5kg', 'PCS', 100, 50000, 65000, 'BR001', NULL, 5, 50, 5, 0, 30, true, now()),
-- product 2
('22222222-2222-2222-2222-222222222222', 'Gula Pasir 1kg', 'PCS', 200, 12000, 15000, 'GL001', NULL, 10, 100, 10, 0, 25, true, now()),
-- product 3
('33333333-3333-3333-3333-333333333333', 'Minyak Goreng 2L', 'PCS', 80, 24000, 30000, 'MG001', NULL, 5, 40, 5, 0, 25, true, now()),
-- product 4
('44444444-4444-4444-4444-444444444444', 'Tepung Terigu 1kg', 'PCS', 150, 9000, 12000, 'TP001', NULL, 10, 80, 10, 0, 33, true, now()),
-- product 5
('55555555-5555-5555-5555-555555555555', 'Susu UHT 1L', 'PCS', 120, 10000, 13500, 'SS001', NULL, 5, 60, 5, 0, 35, true, now());

COMMIT;