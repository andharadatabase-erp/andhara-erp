const { Pool } = require('pg');

const connectionString = process.env.DATABASE_URL || 'postgresql://andhara_user:AndharaSec2026!@127.0.0.1:5432/andhara_erp_db';

const pool = new Pool({
  connectionString,
  connectionTimeoutMillis: 5000,
});

async function initAndharaDatabase() {
  console.log('====================================================');
  console.log('🚀 INISIALISASI DATABASE BARU: CV ANDHARA KONVEKSI');
  console.log('====================================================');
  console.log('[1/4] Menghubungkan ke PostgreSQL...');
  
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    console.log('[2/4] Membuat struktur tabel ERP...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS erp_orders (
        id VARCHAR(100) PRIMARY KEY,
        spk_number VARCHAR(100),
        customer_name VARCHAR(255),
        customer_phone VARCHAR(100),
        production_status VARCHAR(50),
        payment_status VARCHAR(50),
        total_amount NUMERIC(15, 2) DEFAULT 0,
        paid_amount NUMERIC(15, 2) DEFAULT 0,
        remaining_amount NUMERIC(15, 2) DEFAULT 0,
        deadline_date VARCHAR(50),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        data JSONB NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_andhara_orders_spk ON erp_orders(spk_number);
      CREATE INDEX IF NOT EXISTS idx_andhara_orders_status ON erp_orders(production_status);
      CREATE INDEX IF NOT EXISTS idx_andhara_orders_customer ON erp_orders(customer_name);

      CREATE TABLE IF NOT EXISTS erp_transactions (
        id VARCHAR(100) PRIMARY KEY,
        type VARCHAR(20) NOT NULL,
        category VARCHAR(100),
        amount NUMERIC(15, 2) NOT NULL DEFAULT 0,
        date VARCHAR(50),
        description TEXT,
        account_name VARCHAR(100),
        spk_number VARCHAR(100),
        receipt_url TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        data JSONB NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_andhara_tx_type ON erp_transactions(type);
      CREATE INDEX IF NOT EXISTS idx_andhara_tx_date ON erp_transactions(date);
      CREATE INDEX IF NOT EXISTS idx_andhara_tx_spk ON erp_transactions(spk_number);

      CREATE TABLE IF NOT EXISTS erp_inventory (
        id VARCHAR(100) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        category VARCHAR(100),
        stock NUMERIC(15, 2) DEFAULT 0,
        unit VARCHAR(50),
        unit_cost NUMERIC(15, 2) DEFAULT 0,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        data JSONB NOT NULL
      );

      CREATE TABLE IF NOT EXISTS erp_employees (
        id VARCHAR(100) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        username VARCHAR(100) UNIQUE,
        division VARCHAR(50),
        role VARCHAR(50),
        is_active BOOLEAN DEFAULT TRUE,
        data JSONB NOT NULL
      );

      CREATE TABLE IF NOT EXISTS erp_attendances (
        id VARCHAR(100) PRIMARY KEY,
        employee_id VARCHAR(100),
        date VARCHAR(50),
        status VARCHAR(50),
        check_in_time VARCHAR(50),
        check_out_time VARCHAR(50),
        data JSONB NOT NULL
      );

      CREATE TABLE IF NOT EXISTS erp_tombstones (
        entity_id VARCHAR(100) PRIMARY KEY,
        entity_type VARCHAR(50) NOT NULL,
        deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS erp_system_kv (
        key VARCHAR(100) PRIMARY KEY,
        value JSONB NOT NULL,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);

    console.log('[3/4] Mendaftarkan Akun Karyawan & Owner CV ANDHARA KONVEKSI...');
    const defaultEmployees = [
      {
        id: 'ADH-EMP-001',
        name: 'Direktur Utama (Owner)',
        username: 'owner_andhara',
        division: 'owner',
        role: 'owner',
        data: {
          id: 'ADH-EMP-001',
          fullName: 'Direktur Utama (Owner)',
          position: 'Owner & Direktur Utama (CEO)',
          division: 'owner',
          username: 'owner_andhara',
          password: 'andhara2026password',
          status: 'AKTIF',
          baseSalary: 5000000,
          mealAllowancePerDay: 10000,
          avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&q=80',
          joinDate: '2026-01-01'
        }
      },
      {
        id: 'ADH-EMP-002',
        name: 'Admin Operasional',
        username: 'admin_andhara',
        division: 'admin',
        role: 'admin',
        data: {
          id: 'ADH-EMP-002',
          fullName: 'Admin Operasional',
          position: 'Admin & Keuangan',
          division: 'admin',
          username: 'admin_andhara',
          password: 'andhara2026password',
          status: 'AKTIF',
          baseSalary: 3000000,
          mealAllowancePerDay: 10000,
          avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&q=80',
          joinDate: '2026-01-01'
        }
      },
      {
        id: 'ADH-EMP-003',
        name: 'Desainer Grafis',
        username: 'desain_andhara',
        division: 'desain',
        role: 'desain',
        data: {
          id: 'ADH-EMP-003',
          fullName: 'Desainer Grafis',
          position: 'Desain Grafis & Mockup',
          division: 'desain',
          username: 'desain_andhara',
          password: 'andhara2026password',
          status: 'AKTIF',
          baseSalary: 2500000,
          mealAllowancePerDay: 10000,
          avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&q=80',
          joinDate: '2026-01-01'
        }
      },
      {
        id: 'ADH-EMP-004',
        name: 'Kepala Produksi',
        username: 'produksi_andhara',
        division: 'produksi',
        role: 'produksi',
        data: {
          id: 'ADH-EMP-004',
          fullName: 'Kepala Produksi',
          position: 'Kepala Produksi & Garment',
          division: 'produksi',
          username: 'produksi_andhara',
          password: 'andhara2026password',
          status: 'AKTIF',
          baseSalary: 3000000,
          mealAllowancePerDay: 10000,
          avatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=200&q=80',
          joinDate: '2026-01-01'
        }
      },
      {
        id: 'ADH-EMP-005',
        name: 'Purchasing & Gudang',
        username: 'purchasing_andhara',
        division: 'purchasing',
        role: 'purchasing',
        data: {
          id: 'ADH-EMP-005',
          fullName: 'Purchasing & Gudang',
          position: 'Purchasing & Logistik',
          division: 'purchasing',
          username: 'purchasing_andhara',
          password: 'andhara2026password',
          status: 'AKTIF',
          baseSalary: 2500000,
          mealAllowancePerDay: 10000,
          avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=200&q=80',
          joinDate: '2026-01-01'
        }
      },
      {
        id: 'ADH-EMP-006',
        name: 'Tim Marketing & Sales',
        username: 'marketing_andhara',
        division: 'marketing',
        role: 'marketing',
        data: {
          id: 'ADH-EMP-006',
          fullName: 'Tim Marketing & Sales',
          position: 'Sales & Marketing',
          division: 'marketing',
          username: 'marketing_andhara',
          password: 'andhara2026password',
          status: 'AKTIF',
          baseSalary: 2500000,
          mealAllowancePerDay: 10000,
          avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=200&q=80',
          joinDate: '2026-01-01'
        }
      },
      {
        id: 'ADH-EMP-007',
        name: 'Content Creator',
        username: 'content_andhara',
        division: 'content',
        role: 'content',
        data: {
          id: 'ADH-EMP-007',
          fullName: 'Content Creator',
          position: 'Content Creator Studio',
          division: 'content',
          username: 'content_andhara',
          password: 'andhara2026password',
          status: 'AKTIF',
          baseSalary: 2500000,
          mealAllowancePerDay: 10000,
          avatar: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=200&q=80',
          joinDate: '2026-01-01'
        }
      }
    ];

    for (const emp of defaultEmployees) {
      await client.query(`
        INSERT INTO erp_employees (id, name, username, division, role, data)
        VALUES ($1, $2, $3, $4, $5, $6)
        ON CONFLICT (id) DO UPDATE SET
          name = EXCLUDED.name,
          username = EXCLUDED.username,
          division = EXCLUDED.division,
          role = EXCLUDED.role,
          data = EXCLUDED.data
      `, [emp.id, emp.name, emp.username, emp.division, emp.role, JSON.stringify(emp.data)]);
    }

    console.log('[4/4] Menyiapkan Master Data Konveksi (Katalog Produk & Kain)...');
    const defaultProductTypes = [
      { id: 'prod_kaos', name: 'Kaos Oblong / T-Shirt Cotton', category: 'Atasan' },
      { id: 'prod_polo', name: 'Polo Shirt Wangki Kerah', category: 'Atasan' },
      { id: 'prod_kemeja', name: 'Kemeja PDH / PDL Lapangan', category: 'Seragam' },
      { id: 'prod_jaket', name: 'Jaket Bomber / Coach / Parka', category: 'Outwear' },
      { id: 'prod_hoodie', name: 'Hoodie & Sweater Crewneck', category: 'Outwear' },
      { id: 'prod_rompi', name: 'Rompi Lapangan / Rompi Safety', category: 'Seragam' },
      { id: 'prod_jersey', name: 'Jersey Printing Sublim', category: 'Sportswear' }
    ];

    const defaultFabrics = [
      { id: 'fab_combed_30s', name: 'Cotton Combed 30s Reaktif', category: 'Katun' },
      { id: 'fab_combed_24s', name: 'Cotton Combed 24s Premium', category: 'Katun' },
      { id: 'fab_lacoste_cvc', name: 'Lacoste Pique CVC 24s', category: 'Polo' },
      { id: 'fab_drill_american', name: 'American Drill 1919 Original', category: 'Drill' },
      { id: 'fab_drill_japan', name: 'Japan Drill Nagata', category: 'Drill' },
      { id: 'fab_taslan', name: 'Taslan Milky Waterproof', category: 'Parasut' },
      { id: 'fab_fleece', name: 'Cotton Fleece Tebal 280-300 gsm', category: 'Fleece' }
    ];

    await client.query(`
      INSERT INTO erp_system_kv (key, value) VALUES 
        ($1, $2),
        ($3, $4)
      ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()
    `, [
      'catalogProductTypes', JSON.stringify(defaultProductTypes),
      'catalogFabricOptions', JSON.stringify(defaultFabrics)
    ]);

    await client.query('COMMIT');

    console.log('====================================================');
    console.log('✅ DATABASE CV ANDHARA KONVEKSI SIAP DIGUNAKAN!');
    console.log(' Akun Utama Owner:');
    console.log('   Username: owner_andhara');
    console.log('   Password: andhara2026password');
    console.log(' Akun Admin:');
    console.log('   Username: admin_andhara');
    console.log('   Password: andhara2026password');
    console.log('====================================================');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Gagal inisialisasi database:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

initAndharaDatabase().then(() => {
  process.exit(0);
}).catch((e) => {
  console.error(e);
  process.exit(1);
});
