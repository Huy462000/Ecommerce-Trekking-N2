SET NAMES utf8mb4;

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  phone VARCHAR(15) NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,
  role ENUM('customer','operator','admin') NOT NULL DEFAULT 'customer',
  is_locked TINYINT NOT NULL DEFAULT 0,
  emergency_name VARCHAR(100),
  emergency_phone VARCHAR(15),
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE password_resets (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  token_hash CHAR(64) NOT NULL UNIQUE,
  expires_at DATETIME NOT NULL,
  used_at DATETIME,
  FOREIGN KEY (user_id) REFERENCES users(id)
);
CREATE TABLE locations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(100) NOT NULL UNIQUE
);
CREATE TABLE tours (
  id INT AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(120) NOT NULL UNIQUE,
  name VARCHAR(150) NOT NULL,
  location_id INT NOT NULL,
  level ENUM('easy','medium','hard') NOT NULL,
  days INT NOT NULL,
  distance_km DECIMAL(5,1),
  elevation_m INT,
  image VARCHAR(255),
  itinerary TEXT,
  is_hidden TINYINT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (location_id) REFERENCES locations(id)
);
CREATE TABLE departures (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tour_id INT NOT NULL,
  start_date DATE NOT NULL,
  capacity INT NOT NULL,
  min_people INT NOT NULL DEFAULT 1,
  price_full INT NOT NULL,
  price_self INT NOT NULL,
  status ENUM('open','closed','postponed') NOT NULL DEFAULT 'open',
  INDEX (tour_id, start_date),
  FOREIGN KEY (tour_id) REFERENCES tours(id)
);
CREATE TABLE equipment (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  price INT NOT NULL,
  is_active TINYINT NOT NULL DEFAULT 1
);
CREATE TABLE bookings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) NOT NULL UNIQUE,
  user_id INT NOT NULL,
  departure_id INT NOT NULL,
  people INT NOT NULL,
  ticket_type ENUM('full','self') NOT NULL,
  total INT NOT NULL,
  status ENUM('pending_payment','confirmed','change_requested','needs_refund','completed','cancelled') NOT NULL,
  emergency_name VARCHAR(100) NOT NULL,
  emergency_phone VARCHAR(15) NOT NULL,
  hold_expires_at DATETIME NOT NULL,
  refunded_at DATETIME,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (departure_id, status, hold_expires_at),
  INDEX (user_id),
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (departure_id) REFERENCES departures(id)
);
CREATE TABLE travelers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_id INT NOT NULL,
  full_name VARCHAR(100) NOT NULL,
  phone VARCHAR(15),
  FOREIGN KEY (booking_id) REFERENCES bookings(id)
);
CREATE TABLE booking_equipment (
  booking_id INT NOT NULL,
  equipment_id INT NOT NULL,
  quantity INT NOT NULL,
  unit_price INT NOT NULL,
  PRIMARY KEY (booking_id, equipment_id),
  FOREIGN KEY (booking_id) REFERENCES bookings(id),
  FOREIGN KEY (equipment_id) REFERENCES equipment(id)
);
CREATE TABLE payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_id INT NOT NULL,
  txn_ref VARCHAR(50) NOT NULL UNIQUE,
  amount INT NOT NULL,
  status ENUM('pending','success','failed') NOT NULL DEFAULT 'pending',
  transaction_no VARCHAR(30),
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (booking_id) REFERENCES bookings(id)
);
CREATE TABLE booking_requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_id INT NOT NULL,
  type ENUM('cancel','reschedule') NOT NULL,
  reason VARCHAR(500),
  new_departure_id INT,
  status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (booking_id) REFERENCES bookings(id),
  FOREIGN KEY (new_departure_id) REFERENCES departures(id)
);
CREATE TABLE booking_status_history (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_id INT NOT NULL,
  from_status VARCHAR(30),
  to_status VARCHAR(30) NOT NULL,
  changed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (booking_id) REFERENCES bookings(id)
);
CREATE TABLE consultations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  phone VARCHAR(15) NOT NULL,
  content VARCHAR(2000) NOT NULL,
  status ENUM('new','handled') NOT NULL DEFAULT 'new',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
