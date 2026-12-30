SET NAMES utf8mb4;
INSERT INTO locations (name, slug) VALUES ('Lào Cai','lao-cai'), ('Lâm Đồng','lam-dong');
INSERT INTO tours (slug,name,location_id,level,days,distance_km,elevation_m) VALUES
 ('fansipan-sinchai','Fansipan 3N2Đ - Cung Sín Chải',1,'hard',3,38,3143),
 ('ta-nang-phan-dung','Tà Năng - Phan Dũng 2N1Đ',2,'medium',2,30,1160);
INSERT INTO departures (tour_id,start_date,capacity,price_full,price_self) VALUES
 (1, CURDATE() + INTERVAL 20 DAY, 2, 4290000, 3690000),
 (2, CURDATE() + INTERVAL 30 DAY, 12, 3059700, 2600000);
INSERT INTO equipment (name,price) VALUES ('Gậy trekking',50000), ('Lều 2 người',200000);
