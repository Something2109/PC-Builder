# Brand mappers

Convert the records crawled from the website of each brand (the `data` folder) to parts with the
structure of the database (`Part.DTO` of `@pc-builder/shared/part`). Nothing is saved to the database.

```bash
npm run map-data --workspace=apps/crawler -- --brand msi --file mainboard --verbose
npm run map-data --workspace=apps/crawler -- --out ./mapped
```

- `core/`: record reader, shared parsers (`values.ts`), validation and merging (`finalize.ts`), runner.
- `<brand>/index.ts`: lists the files of the brand; `<brand>/<product>.ts` maps one product;
  `<brand>/<brand>.spec.ts` tests it with real records of each layout met in the data.

## Rules

1. **Never guess.** What the source does not say is left out. What it says but has no matching
   value in the schema is reported with `context.issue`, not forced into a close one.
2. **Every key is accounted for**: read, or listed in `record.ignore(...)` when no column exists.
3. A record that is not a part (category page, empty page) returns `null`. A record grouping
   variants (capacities, kits) returns one part for each.
4. `name` is the marketing name. `code_name` is the manufacturer part number when there is one, else
   the model name; it is unique in the whole database, and two different parts must not share it.
   `url` and `image_url` are absolute URLs. `series` is the product line only when the source tells it.

## Conventions

| Field                                 | Convention                                                                                                                                                                              |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sockets                               | `LGA1700`, `AM5`, `sTR5`: `socket()` and `coolerSockets()`. Compared as plain strings. BGA/PGA names are kept as written                                                                |
| Graphic card, PSU, fan, radiator size | `length` is the long side, `width` the middle one, `height` the thickness. PSU: `width` 150, `height` 86, `length` the depth. Fan: `width` x `length` x thickness `height`              |
| Case size                             | `height`, `width` and `length` (the depth)                                                                                                                                              |
| Frequencies                           | GHz for processors; a single "core clock" of a graphic card is the boost clock; the highest clock when there are several modes                                                          |
| Memory speed                          | Effective data rate in MT/s (`21 Gbps` is 21000)                                                                                                                                        |
| Capacities                            | GB with 1 TB = 1024 GB; drives through `driveCapacity()`; `ram_spec.capacity` is the whole kit and `kit` the number of modules                                                          |
| Maximum speeds of a range             | The highest value for the part ("up to")                                                                                                                                                |
| `mainboard_pcie`                      | Expansion slots only. `width` is the physical slot when stated, `version` the highest supported. `controller` must be told by the source (from the CPU / chipset), else report an issue |
| `mainboard_storage`                   | `M.2 PCIe` for M.2 slots, `SATA` for the ports; one count per connector                                                                                                                 |
| `mainboard_usb`                       | Internal headers, one count per header: `Type-C` for a front Type-C header, else `Type-A`                                                                                               |
| `mainboard_fan`                       | One count per header                                                                                                                                                                    |
| `mainboard_power`, `psu_connector`    | 24 pin: `ATX Main 20 + 4 pin`; 8 pin CPU/EPS: `ATX 12V 4 + 4 pin`; 4 pin CPU: `ATX 12V 4 pin`; 6+2 pin PCIe: `PCIe 6 + 2 pin`; 16 pin: `12VHPWR`. Count connectors, not cables          |
| Graphic card power                    | 8 pin: `PCIe 6 + 2 pin`; 16 pin: `12VHPWR`. Mixed connectors do not fit the two columns: report an issue                                                                                |
| `external_ports`                      | Rear ports of a mainboard, front ports of a case. The names come from the `toString` helpers of `ExternalPorts`                                                                         |
| USB generation                        | The number of the source: `USB 3.2 Gen 1` is `3.2`, `USB 3.1` is `3.1`, `USB4` is `4`                                                                                                   |
| HDMI, DisplayPort                     | Need a version of the enumeration; without one, report an issue                                                                                                                         |
| PSU form factor                       | A standard ATX PSU is `ATX PS/2`; `ATX 3.0` / `ATX12V 2.4` are electrical standards, not form factors                                                                                   |
| Aluminium                             | `Alluminium`, the spelling of the schema                                                                                                                                                |
| Fan bearing, RGB connector            | Only when the source names one of the values of the schema                                                                                                                              |
