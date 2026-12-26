-- The catalog of the tests. It can run again on the same database.
insert ignore into part_information (id, part, name, code_name, slug, created_at, updated_at) values
  ('0b0f1c1e-7f0a-4b6e-9d53-0d6c2f1f0a01', 'cpu', 'Test CPU 5600', 'T5600', 'test-cpu-5600', now(), now()),
  ('0b0f1c1e-7f0a-4b6e-9d53-0d6c2f1f0a02', 'ram', 'Test RAM 32GB', 'TR32', 'test-ram-32', now(), now()),
  ('0b0f1c1e-7f0a-4b6e-9d53-0d6c2f1f0a03', 'psu', 'Test PSU 750W', 'TP750', 'test-psu-750', now(), now());
