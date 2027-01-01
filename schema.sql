CREATE TABLE IF NOT EXISTS packages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  label TEXT NOT NULL,
  diamonds INTEGER NOT NULL,
  price_dzd INTEGER NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  player_id TEXT NOT NULL,
  package_id INTEGER NOT NULL,
  package_label TEXT NOT NULL,
  diamonds INTEGER NOT NULL,
  price_dzd INTEGER NOT NULL,
  payment_method TEXT NOT NULL,
  payment_reference TEXT,
  payment_status TEXT NOT NULL DEFAULT 'pending',
  fulfillment_status TEXT NOT NULL DEFAULT 'waiting',
  created_at TEXT NOT NULL,
  updated_at TEXT
);
INSERT INTO packages(label,diamonds,price_dzd,active,sort_order)
SELECT '100 جوهرة',100,0,1,1 WHERE NOT EXISTS(SELECT 1 FROM packages);
INSERT INTO packages(label,diamonds,price_dzd,active,sort_order) VALUES
('310 جوهرة',310,0,1,2),('520 جوهرة',520,0,1,3),
('1060 جوهرة',1060,0,1,4),('2180 جوهرة',2180,0,1,5),('5600 جوهرة',5600,0,1,6);
