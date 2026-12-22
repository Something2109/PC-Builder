/**
 * The schema of the database when the migrations were introduced,
 * generated from the models (`Connection.sync()`) and frozen here.
 * Do not edit: change the schema with a new migration instead.
 */
const BaselineSchema: { table: string; statements: string[] }[] = [
  {
    table: "alias_entry",
    statements: [
      "CREATE TABLE IF NOT EXISTS `alias_entry` (`id` INTEGER auto_increment , `product` VARCHAR(50), `info` VARCHAR(50), `attribute` VARCHAR(50), `alias` VARCHAR(100), `source` ENUM('seed', 'learned', 'manual'), `frequency` INTEGER, `confidence` FLOAT, `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`)) ENGINE=InnoDB",
      "ALTER TABLE `alias_entry` ADD UNIQUE INDEX `unique_alias_entry` (`product`, `info`, `attribute`, `alias`)",
      "ALTER TABLE `alias_entry` ADD INDEX `alias_lookup` (`product`, `alias`)",
      "ALTER TABLE `alias_entry` ADD INDEX `forward_lookup` (`product`, `info`)",
    ],
  },
  {
    table: "alias_learner_log",
    statements: [
      "CREATE TABLE IF NOT EXISTS `alias_learner_log` (`id` INTEGER auto_increment , `product` VARCHAR(255), `info` VARCHAR(255), `attribute` VARCHAR(255), `raw_key` VARCHAR(255), `normalized_key` VARCHAR(255), `match_type` VARCHAR(255), `match_score` FLOAT, `status` ENUM('auto', 'approved', 'rejected'), `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`)) ENGINE=InnoDB",
    ],
  },
  {
    table: "brands",
    statements: [
      "CREATE TABLE IF NOT EXISTS `brands` (`id` INTEGER auto_increment , `name` VARCHAR(255) NOT NULL UNIQUE, `logo_url` VARCHAR(255), PRIMARY KEY (`id`)) ENGINE=InnoDB",
    ],
  },
  {
    table: "series",
    statements: [
      "CREATE TABLE IF NOT EXISTS `series` (`id` INTEGER auto_increment , `name` VARCHAR(255) NOT NULL, `brand_id` INTEGER NOT NULL, PRIMARY KEY (`id`), FOREIGN KEY (`brand_id`) REFERENCES `brands` (`id`) ON DELETE CASCADE ON UPDATE CASCADE) ENGINE=InnoDB",
    ],
  },
  {
    table: "part_information",
    statements: [
      "CREATE TABLE IF NOT EXISTS `part_information` (`id` CHAR(36) BINARY , `part` VARCHAR(255), `name` VARCHAR(255) NOT NULL, `code_name` VARCHAR(255) UNIQUE, `slug` VARCHAR(255) NOT NULL, `brand_id` INTEGER, `series_id` INTEGER, `launch_date` DATETIME, `url` VARCHAR(255), `image_url` VARCHAR(255), `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`), FOREIGN KEY (`brand_id`) REFERENCES `brands` (`id`) ON DELETE SET NULL ON UPDATE CASCADE, FOREIGN KEY (`series_id`) REFERENCES `series` (`id`) ON DELETE SET NULL ON UPDATE CASCADE) ENGINE=InnoDB",
      "ALTER TABLE `part_information` ADD INDEX `part_idx` (`part`)",
      "ALTER TABLE `part_information` ADD INDEX `brand_idx` (`brand_id`)",
      "ALTER TABLE `part_information` ADD INDEX `series_idx` (`series_id`)",
      "ALTER TABLE `part_information` ADD INDEX `part_brand_idx` (`part`, `brand_id`)",
      "ALTER TABLE `part_information` ADD INDEX `part_series_idx` (`part`, `series_id`)",
      "ALTER TABLE `part_information` ADD INDEX `slug_idx` (`slug`)",
    ],
  },
  {
    table: "case_fan_support",
    statements: [
      "CREATE TABLE IF NOT EXISTS `case_fan_support` (`id` CHAR(36) BINARY , `case_side` VARCHAR(255) , `form_factor` VARCHAR(255) , `count` TINYINT, `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`, `case_side`, `form_factor`), FOREIGN KEY (`id`) REFERENCES `part_information` (`id`) ON DELETE NO ACTION ON UPDATE CASCADE) ENGINE=InnoDB",
    ],
  },
  {
    table: "case_hard_drive_support",
    statements: [
      "CREATE TABLE IF NOT EXISTS `case_hard_drive_support` (`id` CHAR(36) BINARY , `place` VARCHAR(255) , `form_factor` VARCHAR(255) , `count` TINYINT, `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`, `place`, `form_factor`), FOREIGN KEY (`id`) REFERENCES `part_information` (`id`) ON DELETE NO ACTION ON UPDATE CASCADE) ENGINE=InnoDB",
    ],
  },
  {
    table: "case_mainboard_support",
    statements: [
      "CREATE TABLE IF NOT EXISTS `case_mainboard_support` (`id` CHAR(36) BINARY , `form_factor` VARCHAR(255) , `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`, `form_factor`), FOREIGN KEY (`id`) REFERENCES `part_information` (`id`) ON DELETE NO ACTION ON UPDATE CASCADE) ENGINE=InnoDB",
      "ALTER TABLE `case_mainboard_support` ADD INDEX `case_mb_form_idx` (`form_factor`)",
    ],
  },
  {
    table: "case_psu_support",
    statements: [
      "CREATE TABLE IF NOT EXISTS `case_psu_support` (`id` CHAR(36) BINARY , `psu_support` VARCHAR(255) , `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`, `psu_support`), FOREIGN KEY (`id`) REFERENCES `part_information` (`id`) ON DELETE NO ACTION ON UPDATE CASCADE) ENGINE=InnoDB",
      "ALTER TABLE `case_psu_support` ADD INDEX `case_psu_form_idx` (`psu_support`)",
    ],
  },
  {
    table: "case_radiator_support",
    statements: [
      "CREATE TABLE IF NOT EXISTS `case_radiator_support` (`id` CHAR(36) BINARY , `case_side` VARCHAR(255) , `form_factor` VARCHAR(255) , `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`, `case_side`, `form_factor`), FOREIGN KEY (`id`) REFERENCES `part_information` (`id`) ON DELETE NO ACTION ON UPDATE CASCADE) ENGINE=InnoDB",
      "ALTER TABLE `case_radiator_support` ADD INDEX `case_rad_form_idx` (`form_factor`)",
    ],
  },
  {
    table: "case_spec",
    statements: [
      "CREATE TABLE IF NOT EXISTS `case_spec` (`id` CHAR(36) BINARY , `form_factor` VARCHAR(255), `width` FLOAT, `length` FLOAT, `height` FLOAT, `expansion_slot` INTEGER, `max_cooler_height` FLOAT, `max_psu_length` FLOAT, `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`), FOREIGN KEY (`id`) REFERENCES `part_information` (`id`) ON DELETE NO ACTION ON UPDATE CASCADE) ENGINE=InnoDB",
      "ALTER TABLE `case_spec` ADD INDEX `case_spec_form_idx` (`form_factor`)",
    ],
  },
  {
    table: "cpu_block_socket",
    statements: [
      "CREATE TABLE IF NOT EXISTS `cpu_block_socket` (`id` CHAR(36) BINARY , `socket` VARCHAR(255) , `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`, `socket`), FOREIGN KEY (`id`) REFERENCES `part_information` (`id`) ON DELETE NO ACTION ON UPDATE CASCADE) ENGINE=InnoDB",
      "ALTER TABLE `cpu_block_socket` ADD INDEX `cpu_block_socket_idx` (`socket`)",
    ],
  },
  {
    table: "cpu_block_spec",
    statements: [
      "CREATE TABLE IF NOT EXISTS `cpu_block_spec` (`id` CHAR(36) BINARY , `plate` VARCHAR(255), `rgb` VARCHAR(255), `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`), FOREIGN KEY (`id`) REFERENCES `part_information` (`id`) ON DELETE NO ACTION ON UPDATE CASCADE) ENGINE=InnoDB",
      "ALTER TABLE `cpu_block_spec` ADD INDEX `cpu_block_spec_plate_idx` (`plate`)",
    ],
  },
  {
    table: "cpu_core_config",
    statements: [
      "CREATE TABLE IF NOT EXISTS `cpu_core_config` (`id` CHAR(36) BINARY , `name` VARCHAR(255) , `count` TINYINT, `base_frequency` FLOAT, `turbo_frequency` FLOAT, `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`, `name`), FOREIGN KEY (`id`) REFERENCES `part_information` (`id`) ON DELETE NO ACTION ON UPDATE CASCADE) ENGINE=InnoDB",
    ],
  },
  {
    table: "cpu_memory",
    statements: [
      "CREATE TABLE IF NOT EXISTS `cpu_memory` (`id` CHAR(36) BINARY , `type` VARCHAR(255) , `speed` INTEGER, `capacity` FLOAT, `channel_count` TINYINT, `bandwidth` FLOAT, `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`, `type`), FOREIGN KEY (`id`) REFERENCES `part_information` (`id`) ON DELETE NO ACTION ON UPDATE CASCADE) ENGINE=InnoDB",
    ],
  },
  {
    table: "cpu_performance",
    statements: [
      "CREATE TABLE IF NOT EXISTS `cpu_performance` (`id` CHAR(36) BINARY , `base_frequency` FLOAT, `turbo_frequency` FLOAT, `tdp` INTEGER, `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`), FOREIGN KEY (`id`) REFERENCES `part_information` (`id`) ON DELETE NO ACTION ON UPDATE CASCADE) ENGINE=InnoDB",
      "ALTER TABLE `cpu_performance` ADD INDEX `cpu_perf_tdp_idx` (`tdp`)",
    ],
  },
  {
    table: "cpu_spec",
    statements: [
      "CREATE TABLE IF NOT EXISTS `cpu_spec` (`id` CHAR(36) BINARY , `family` VARCHAR(255), `socket` VARCHAR(255), `total_cores` INTEGER, `total_threads` INTEGER, `lithography` VARCHAR(255), `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`), FOREIGN KEY (`id`) REFERENCES `part_information` (`id`) ON DELETE NO ACTION ON UPDATE CASCADE) ENGINE=InnoDB",
      "ALTER TABLE `cpu_spec` ADD INDEX `cpu_spec_socket_idx` (`socket`)",
      "ALTER TABLE `cpu_spec` ADD INDEX `cpu_spec_cores_idx` (`total_cores`)",
    ],
  },
  {
    table: "fan_spec",
    statements: [
      "CREATE TABLE IF NOT EXISTS `fan_spec` (`id` CHAR(36) BINARY , `form_factor` VARCHAR(255), `width` FLOAT, `length` FLOAT, `height` FLOAT, `count` TINYINT, `voltage` FLOAT, `speed` INTEGER, `airflow` FLOAT, `noise` FLOAT, `static_pressure` FLOAT, `bearing` VARCHAR(255), `connector` VARCHAR(255), `rgb` VARCHAR(255), `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`), FOREIGN KEY (`id`) REFERENCES `part_information` (`id`) ON DELETE NO ACTION ON UPDATE CASCADE) ENGINE=InnoDB",
      "ALTER TABLE `fan_spec` ADD INDEX `fan_spec_form_idx` (`form_factor`)",
      "ALTER TABLE `fan_spec` ADD INDEX `fan_spec_speed_idx` (`speed`)",
    ],
  },
  {
    table: "gpu_feature",
    statements: [
      "CREATE TABLE IF NOT EXISTS `gpu_feature` (`id` CHAR(36) BINARY , `direct_x` VARCHAR(255), `open_g_l` VARCHAR(255), `open_c_l` VARCHAR(255), `vulkan` VARCHAR(255), `c_u_d_a` VARCHAR(255), `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`), FOREIGN KEY (`id`) REFERENCES `part_information` (`id`) ON DELETE NO ACTION ON UPDATE CASCADE) ENGINE=InnoDB",
    ],
  },
  {
    table: "gpu_memory",
    statements: [
      "CREATE TABLE IF NOT EXISTS `gpu_memory` (`id` CHAR(36) BINARY , `type` VARCHAR(255), `speed` INTEGER, `capacity` FLOAT, `bandwidth` FLOAT, `bus_width` INTEGER, `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`), FOREIGN KEY (`id`) REFERENCES `part_information` (`id`) ON DELETE NO ACTION ON UPDATE CASCADE) ENGINE=InnoDB",
      "ALTER TABLE `gpu_memory` ADD INDEX `gpu_mem_capacity_idx` (`capacity`)",
      "ALTER TABLE `gpu_memory` ADD INDEX `gpu_mem_type_idx` (`type`)",
    ],
  },
  {
    table: "gpu_performance",
    statements: [
      "CREATE TABLE IF NOT EXISTS `gpu_performance` (`id` CHAR(36) BINARY , `base_frequency` FLOAT, `boost_frequency` FLOAT, `tdp` INTEGER, `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`), FOREIGN KEY (`id`) REFERENCES `part_information` (`id`) ON DELETE NO ACTION ON UPDATE CASCADE) ENGINE=InnoDB",
      "ALTER TABLE `gpu_performance` ADD INDEX `gpu_perf_tdp_idx` (`tdp`)",
    ],
  },
  {
    table: "gpu_spec",
    statements: [
      "CREATE TABLE IF NOT EXISTS `gpu_spec` (`id` CHAR(36) BINARY , `family` VARCHAR(255), `core_count` INTEGER, `rops` INTEGER, `tmus` INTEGER, `execution_unit` INTEGER, `ray_tracing` INTEGER, `tensor` INTEGER, `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`), FOREIGN KEY (`id`) REFERENCES `part_information` (`id`) ON DELETE NO ACTION ON UPDATE CASCADE) ENGINE=InnoDB",
      "ALTER TABLE `gpu_spec` ADD INDEX `gpu_spec_cores_idx` (`core_count`)",
    ],
  },
  {
    table: "graphic_card_external_port",
    statements: [
      "CREATE TABLE IF NOT EXISTS `graphic_card_external_port` (`id` CHAR(36) BINARY , `type` VARCHAR(255) , `name` VARCHAR(255) , `count` TINYINT, `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`, `type`, `name`), FOREIGN KEY (`id`) REFERENCES `part_information` (`id`) ON DELETE NO ACTION ON UPDATE CASCADE) ENGINE=InnoDB",
    ],
  },
  {
    table: "graphic_card_spec",
    statements: [
      "CREATE TABLE IF NOT EXISTS `graphic_card_spec` (`id` CHAR(36) BINARY , `width` FLOAT, `length` FLOAT, `height` FLOAT, `pcie` INTEGER, `minimum_psu` INTEGER, `power_connector` VARCHAR(255), `power_connector_count` TINYINT, `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`), FOREIGN KEY (`id`) REFERENCES `part_information` (`id`) ON DELETE NO ACTION ON UPDATE CASCADE) ENGINE=InnoDB",
      "ALTER TABLE `graphic_card_spec` ADD INDEX `gc_spec_min_psu_idx` (`minimum_psu`)",
    ],
  },
  {
    table: "hdd_spec",
    statements: [
      "CREATE TABLE IF NOT EXISTS `hdd_spec` (`id` CHAR(36) BINARY , `rotational_speed` INTEGER, `capacity` TINYINT, `form_factor` VARCHAR(255), `interface` VARCHAR(255), `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`), FOREIGN KEY (`id`) REFERENCES `part_information` (`id`) ON DELETE NO ACTION ON UPDATE CASCADE) ENGINE=InnoDB",
      "ALTER TABLE `hdd_spec` ADD INDEX `hdd_spec_capacity_idx` (`capacity`)",
      "ALTER TABLE `hdd_spec` ADD INDEX `hdd_spec_interface_idx` (`interface`)",
      "ALTER TABLE `hdd_spec` ADD INDEX `hdd_spec_rpm_idx` (`rotational_speed`)",
    ],
  },
  {
    table: "mainboard_fan",
    statements: [
      "CREATE TABLE IF NOT EXISTS `mainboard_fan` (`id` CHAR(36) BINARY , `type` VARCHAR(255) , `connector` VARCHAR(255) , `count` TINYINT, `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`, `type`, `connector`), FOREIGN KEY (`id`) REFERENCES `part_information` (`id`) ON DELETE NO ACTION ON UPDATE CASCADE) ENGINE=InnoDB",
    ],
  },
  {
    table: "mainboard_pcie",
    statements: [
      "CREATE TABLE IF NOT EXISTS `mainboard_pcie` (`id` CHAR(36) BINARY , `controller` VARCHAR(255) , `version` TINYINT , `width` VARCHAR(255) , `count` TINYINT, `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`, `controller`, `version`, `width`), FOREIGN KEY (`id`) REFERENCES `part_information` (`id`) ON DELETE NO ACTION ON UPDATE CASCADE) ENGINE=InnoDB",
    ],
  },
  {
    table: "mainboard_power",
    statements: [
      "CREATE TABLE IF NOT EXISTS `mainboard_power` (`id` CHAR(36) BINARY , `type` VARCHAR(255) , `count` TINYINT, `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`, `type`), FOREIGN KEY (`id`) REFERENCES `part_information` (`id`) ON DELETE NO ACTION ON UPDATE CASCADE) ENGINE=InnoDB",
    ],
  },
  {
    table: "mainboard_spec",
    statements: [
      "CREATE TABLE IF NOT EXISTS `mainboard_spec` (`id` CHAR(36) BINARY , `form_factor` VARCHAR(255), `socket` VARCHAR(255), `chipset` VARCHAR(255), `ram_form_factor` VARCHAR(255), `ram_interface` VARCHAR(255), `ram_slot` TINYINT, `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`), FOREIGN KEY (`id`) REFERENCES `part_information` (`id`) ON DELETE NO ACTION ON UPDATE CASCADE) ENGINE=InnoDB",
      "ALTER TABLE `mainboard_spec` ADD INDEX `mb_spec_socket_idx` (`socket`)",
      "ALTER TABLE `mainboard_spec` ADD INDEX `mb_spec_form_idx` (`form_factor`)",
      "ALTER TABLE `mainboard_spec` ADD INDEX `mb_spec_ram_form_idx` (`ram_form_factor`)",
      "ALTER TABLE `mainboard_spec` ADD INDEX `mb_spec_ram_interface_idx` (`ram_interface`)",
    ],
  },
  {
    table: "mainboard_storage",
    statements: [
      "CREATE TABLE IF NOT EXISTS `mainboard_storage` (`id` CHAR(36) BINARY , `form_factor` VARCHAR(255) , `count` TINYINT, `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`, `form_factor`), FOREIGN KEY (`id`) REFERENCES `part_information` (`id`) ON DELETE NO ACTION ON UPDATE CASCADE) ENGINE=InnoDB",
    ],
  },
  {
    table: "mainboard_usb",
    statements: [
      "CREATE TABLE IF NOT EXISTS `mainboard_usb` (`id` CHAR(36) BINARY , `generation` VARCHAR(255) , `connector` VARCHAR(255) , `count` TINYINT, `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`, `generation`, `connector`), FOREIGN KEY (`id`) REFERENCES `part_information` (`id`) ON DELETE NO ACTION ON UPDATE CASCADE) ENGINE=InnoDB",
    ],
  },
  {
    table: "external_ports",
    statements: [
      "CREATE TABLE IF NOT EXISTS `external_ports` (`id` CHAR(36) BINARY , `type` VARCHAR(255) , `name` VARCHAR(255) , `count` TINYINT, `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`, `type`, `name`), FOREIGN KEY (`id`) REFERENCES `part_information` (`id`) ON DELETE NO ACTION ON UPDATE CASCADE) ENGINE=InnoDB",
    ],
  },
  {
    table: "processor_cache",
    statements: [
      "CREATE TABLE IF NOT EXISTS `processor_cache` (`id` CHAR(36) BINARY , `l1_cache` FLOAT, `l2_cache` FLOAT, `l3_cache` FLOAT, `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`), FOREIGN KEY (`id`) REFERENCES `part_information` (`id`) ON DELETE NO ACTION ON UPDATE CASCADE) ENGINE=InnoDB",
      "ALTER TABLE `processor_cache` ADD INDEX `proc_cache_L3_idx` (`L3_cache`)",
    ],
  },
  {
    table: "psu_connector",
    statements: [
      "CREATE TABLE IF NOT EXISTS `psu_connector` (`id` CHAR(36) BINARY , `type` VARCHAR(255) , `count` TINYINT, `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`, `type`), FOREIGN KEY (`id`) REFERENCES `part_information` (`id`) ON DELETE NO ACTION ON UPDATE CASCADE) ENGINE=InnoDB",
    ],
  },
  {
    table: "psu_spec",
    statements: [
      "CREATE TABLE IF NOT EXISTS `psu_spec` (`id` CHAR(36) BINARY , `wattage` INTEGER, `efficiency` VARCHAR(255), `form_factor` VARCHAR(255), `width` INTEGER, `length` INTEGER, `height` INTEGER, `modular` VARCHAR(255), `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`), FOREIGN KEY (`id`) REFERENCES `part_information` (`id`) ON DELETE NO ACTION ON UPDATE CASCADE) ENGINE=InnoDB",
      "ALTER TABLE `psu_spec` ADD INDEX `psu_spec_form_idx` (`form_factor`)",
      "ALTER TABLE `psu_spec` ADD INDEX `psu_spec_wattage_idx` (`wattage`)",
      "ALTER TABLE `psu_spec` ADD INDEX `psu_spec_eff_idx` (`efficiency`)",
      "ALTER TABLE `psu_spec` ADD INDEX `psu_spec_modular_idx` (`modular`)",
    ],
  },
  {
    table: "pump_spec",
    statements: [
      "CREATE TABLE IF NOT EXISTS `pump_spec` (`id` CHAR(36) BINARY , `form_factor` VARCHAR(255), `width` FLOAT, `length` FLOAT, `height` FLOAT, `voltage` FLOAT, `wattage` TINYINT, `head_pressure` FLOAT, `flow_rate` INTEGER, `power_connector` VARCHAR(255), `control_connector` VARCHAR(255), `rgb` VARCHAR(255), `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`), FOREIGN KEY (`id`) REFERENCES `part_information` (`id`) ON DELETE NO ACTION ON UPDATE CASCADE) ENGINE=InnoDB",
      "ALTER TABLE `pump_spec` ADD INDEX `pump_spec_form_idx` (`form_factor`)",
    ],
  },
  {
    table: "radiator_spec",
    statements: [
      "CREATE TABLE IF NOT EXISTS `radiator_spec` (`id` CHAR(36) BINARY , `form_factor` VARCHAR(255), `width` FLOAT, `length` FLOAT, `height` FLOAT, `fpi` TINYINT, `material` VARCHAR(255), `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`), FOREIGN KEY (`id`) REFERENCES `part_information` (`id`) ON DELETE NO ACTION ON UPDATE CASCADE) ENGINE=InnoDB",
      "ALTER TABLE `radiator_spec` ADD INDEX `rad_spec_form_idx` (`form_factor`)",
    ],
  },
  {
    table: "ram_spec",
    statements: [
      "CREATE TABLE IF NOT EXISTS `ram_spec` (`id` CHAR(36) BINARY , `speed` INTEGER, `capacity` INTEGER, `voltage` FLOAT, `latency` VARCHAR(255), `kit` TINYINT, `form_factor` VARCHAR(255), `interface` VARCHAR(255), `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`), FOREIGN KEY (`id`) REFERENCES `part_information` (`id`) ON DELETE NO ACTION ON UPDATE CASCADE) ENGINE=InnoDB",
      "ALTER TABLE `ram_spec` ADD INDEX `ram_spec_speed_idx` (`speed`)",
      "ALTER TABLE `ram_spec` ADD INDEX `ram_spec_form_idx` (`form_factor`)",
      "ALTER TABLE `ram_spec` ADD INDEX `ram_spec_capacity_idx` (`capacity`)",
      "ALTER TABLE `ram_spec` ADD INDEX `ram_spec_interface_idx` (`interface`)",
    ],
  },
  {
    table: "ssd_spec",
    statements: [
      "CREATE TABLE IF NOT EXISTS `ssd_spec` (`id` CHAR(36) BINARY , `memory_type` VARCHAR(255), `capacity` INTEGER, `tbw` INTEGER, `form_factor` VARCHAR(255), `interface` VARCHAR(255), `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`), FOREIGN KEY (`id`) REFERENCES `part_information` (`id`) ON DELETE NO ACTION ON UPDATE CASCADE) ENGINE=InnoDB",
      "ALTER TABLE `ssd_spec` ADD INDEX `ssd_spec_capacity_idx` (`capacity`)",
      "ALTER TABLE `ssd_spec` ADD INDEX `ssd_spec_interface_idx` (`interface`)",
    ],
  },
  {
    table: "storage_cache",
    statements: [
      "CREATE TABLE IF NOT EXISTS `storage_cache` (`id` CHAR(36) BINARY , `type` VARCHAR(255), `capacity` FLOAT, `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`), FOREIGN KEY (`id`) REFERENCES `part_information` (`id`) ON DELETE NO ACTION ON UPDATE CASCADE) ENGINE=InnoDB",
    ],
  },
  {
    table: "storage_performance",
    statements: [
      "CREATE TABLE IF NOT EXISTS `storage_performance` (`id` CHAR(36) BINARY , `read_speed` INTEGER, `write_speed` INTEGER, `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`), FOREIGN KEY (`id`) REFERENCES `part_information` (`id`) ON DELETE NO ACTION ON UPDATE CASCADE) ENGINE=InnoDB",
    ],
  },
  {
    table: "retail_product",
    statements: [
      "CREATE TABLE IF NOT EXISTS `retail_product` (`link` VARCHAR(255) , `retailer` VARCHAR(255), `name` VARCHAR(255) NOT NULL, `price` INTEGER DEFAULT 0, `img` VARCHAR(255), `availability` TINYINT(1) DEFAULT false, `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`link`)) ENGINE=InnoDB",
    ],
  },
  {
    table: "user",
    statements: [
      "CREATE TABLE IF NOT EXISTS `user` (`id` CHAR(36) BINARY , `username` VARCHAR(255) NOT NULL, `password` VARCHAR(255) NOT NULL, `refresh_token_hash` VARCHAR(255), `name` VARCHAR(255), `email` VARCHAR(255), `role` VARCHAR(255) DEFAULT 'user', `created_at` DATETIME NOT NULL, `updated_at` DATETIME NOT NULL, PRIMARY KEY (`id`)) ENGINE=InnoDB",
      "ALTER TABLE `user` ADD INDEX `user_username` (`username`)",
    ],
  },
];

export default BaselineSchema;
