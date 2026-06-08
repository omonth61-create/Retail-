# OpenRetail Clone (Workspace)

Panduan singkat menjalankan clone backend/frontend dan import seed PostgreSQL.

Prereqs
- Docker & docker-compose
- Node.js 18+ dan npm

Start PostgreSQL (docker-compose)

```bash
docker compose -f docker-compose.postgres.yml up -d
# tunggu DB siap
docker exec openretail-db pg_isready -U openretail
```

Import schema + seed

```bash
# jika belum, impor skema utama (sudah dilakukan saat container start jika file berada di /docker-entrypoint-initdb.d)
docker exec -i openretail-db psql -U openretail -d openretaildb -f /docker-entrypoint-initdb.d/DbOpenRetail.sql || true
# jalankan seed tambahan yang ada di clone/backend/sql
docker exec -i openretail-db psql -U openretail -d openretaildb < /workspaces/Retail-/open-retail-clone/backend/sql/seed_m_produk.sql
```

Jalankan backend

```bash
cd open-retail-clone/backend
npm install
node index.js
# backend berjalan di http://localhost:5200
```

Jalankan frontend (Vite)

```bash
cd open-retail-clone-frontend
npm install
npm run dev
# buka http://localhost:5173
```

Git: buat branch dan PR

```bash
git checkout -b feat/clone-crud-readme
git add .
git commit -m "feat: add CRUD endpoints, frontend forms, DB seed and README"
git push -u origin feat/clone-crud-readme
# buat PR (menggunakan gh)
gh pr create --title "feat: clone CRUD + README" --body "Add CRUD endpoints, frontend create/update forms, DB seed and README." --base main --head feat/clone-crud-readme
```

Kontak
- Untuk bantuan lanjutan, jalankan server dan kirim log error jika ada.
