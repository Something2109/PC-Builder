-- The catalog of the tests. It can run again on the same database.
insert ignore into part_information (id, part, name, code_name, slug, created_at, updated_at) values
  ('0b0f1c1e-7f0a-4b6e-9d53-0d6c2f1f0a01', 'cpu', 'Test CPU 5600', 'T5600', 'test-cpu-5600', now(), now()),
  ('0b0f1c1e-7f0a-4b6e-9d53-0d6c2f1f0a02', 'ram', 'Test RAM 32GB', 'TR32', 'test-ram-32', now(), now()),
  ('0b0f1c1e-7f0a-4b6e-9d53-0d6c2f1f0a03', 'psu', 'Test PSU 750W', 'TP750', 'test-psu-750', now(), now());

-- A second CPU, to compare with the first one.
insert ignore into part_information (id, part, name, code_name, slug, created_at, updated_at) values
  ('0b0f1c1e-7f0a-4b6e-9d53-0d6c2f1f0a04', 'cpu', 'Test CPU 7700', 'T7700', 'test-cpu-7700', now(), now());

insert ignore into cpu_spec (id, family, socket, total_cores, total_threads, created_at, updated_at) values
  ('0b0f1c1e-7f0a-4b6e-9d53-0d6c2f1f0a01', 'Test Family', 'AM4', 6, 12, now(), now()),
  ('0b0f1c1e-7f0a-4b6e-9d53-0d6c2f1f0a04', null, 'AM4', 8, 16, now(), now());

insert ignore into retail_product (link, retailer, name, price, availability, product, status, part_id, created_at, updated_at) values
  ('https://one.example/cpu', 'shop-one', 'CPU Test 5600', 3290000, 1, 'cpu', 'matched', '0b0f1c1e-7f0a-4b6e-9d53-0d6c2f1f0a01', now(), now()),
  ('https://two.example/cpu', 'shop-two', 'CPU Test 5600', 3100000, 1, 'cpu', 'approved', '0b0f1c1e-7f0a-4b6e-9d53-0d6c2f1f0a01', now(), now()),
  ('https://three.example/cpu', 'shop-three', 'CPU Test 5600', 2000000, 0, 'cpu', 'matched', '0b0f1c1e-7f0a-4b6e-9d53-0d6c2f1f0a01', now(), now());

insert ignore into retail_price (link, recorded_at, price, availability) values
  ('https://two.example/cpu', '2024-09-19 05:00:00', 3500000, 1),
  ('https://two.example/cpu', '2024-12-18 05:00:00', 3100000, 1);

-- A part with a brand and a series, sold by two shops which have a page.
insert ignore into brands (id, name) values (1, 'Test.Brand');
insert ignore into series (id, name, brand_id) values (1, 'Test Series', 1);

insert ignore into part_information (id, part, name, code_name, slug, brand_id, series_id, created_at, updated_at) values
  ('0b0f1c1e-7f0a-4b6e-9d53-0d6c2f1f0a05', 'mainboard', 'Test Board B650', 'TB650', 'test-board-b650', 1, 1, now(), now()),
  ('0b0f1c1e-7f0a-4b6e-9d53-0d6c2f1f0a06', 'mainboard', 'Test Board X870', 'TX870', 'test-board-x870', 1, 1, now(), now());

-- The last two are cheaper, but one is too old and the other is not a sure match.
insert ignore into retail_product (link, retailer, name, price, availability, product, status, part_id, created_at, updated_at) values
  ('https://hacom.vn/test-board', 'hacom', 'Mainboard Test B650', 4100000, 1, 'mainboard', 'matched', '0b0f1c1e-7f0a-4b6e-9d53-0d6c2f1f0a05', now(), now()),
  ('https://hacom.vn/test-board-box', 'hacom', 'Mainboard Test B650 Box', 4300000, 1, 'mainboard', 'approved', '0b0f1c1e-7f0a-4b6e-9d53-0d6c2f1f0a05', now(), now()),
  ('https://gearvn.com/test-board', 'gearvn', 'Mainboard Test B650', 4200000, 1, 'mainboard', 'matched', '0b0f1c1e-7f0a-4b6e-9d53-0d6c2f1f0a05', now(), now()),
  ('https://hacom.vn/test-board-old', 'hacom', 'Mainboard Test X870', 1000000, 1, 'mainboard', 'matched', '0b0f1c1e-7f0a-4b6e-9d53-0d6c2f1f0a06', now(), now() - interval 20 day),
  ('https://hacom.vn/test-board-review', 'hacom', 'Mainboard Test X870', 1100000, 1, 'mainboard', 'review', '0b0f1c1e-7f0a-4b6e-9d53-0d6c2f1f0a06', now(), now());

-- Nobody can sign in with this account: the password is not a hash.
insert ignore into user (id, username, password, role, created_at, updated_at) values
  ('0b0f1c1e-7f0a-4b6e-9d53-0d6c2f1f0b01', 'sample-owner', 'not-a-hash', 'admin', now(), now());

insert ignore into saved_build (id, user_id, name, parts, share_id, sample, created_at, updated_at) values
  ('0b0f1c1e-7f0a-4b6e-9d53-0d6c2f1f0c01', '0b0f1c1e-7f0a-4b6e-9d53-0d6c2f1f0b01', 'Quiet office PC', '{"cpu": "0b0f1c1e-7f0a-4b6e-9d53-0d6c2f1f0a01"}', 'sampleBuildOfTheTests0', 'office', now(), now());
