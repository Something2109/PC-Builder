# Brand mappers

Convert the records crawled from the website of each brand (the `data` folder) to parts with the
structure of the database (`Part.DTO` of `@pc-builder/shared/part`). Nothing is saved to the database.

```bash
npm run map-data --workspace=apps/crawler -- --brand msi --file mainboard --verbose
npm run map-data --workspace=apps/crawler -- --out ./mapped
npm run map-data --workspace=apps/crawler -- --values # every distinct text of every column
```

To save the mapped parts, with the environment of the backend:

```bash
npm run import-parts --workspace=apps/backend -- --dir <mapped folder>         # only tells what would happen
npm run import-parts --workspace=apps/backend -- --dir <mapped folder> --apply
```

The parts crawled from the server (the crawler page) are kept in the table `raw_part` as the website
describes them. Write them to files first, then map and import that folder:

```bash
npm run export-crawled --workspace=apps/backend -- --out <crawled folder> --scraper intel
npm run map-data --workspace=apps/crawler -- --data <crawled folder> --brand intel --out <mapped folder>
```

`import-crawled` does the reverse of `export-crawled`: it keeps the files of a data folder in the database.

```bash
npm run import-crawled --workspace=apps/backend -- --data <data folder>         # only tells what would happen
npm run import-crawled --workspace=apps/backend -- --data <data folder> --apply
```

The parts crawled before this table are in MongoDB. Copy them once, after the migrations:

```bash
npm run move-raw-parts --workspace=apps/backend         # only tells what would happen
npm run move-raw-parts --workspace=apps/backend -- --apply
```

The parts already in the database are left as they are: they are found by code name, by name within
the same brand and product, or by page (`apps/backend/src/part/service/duplicates.ts`). Add `--fill`
to give them the information they miss; a value they already have is never changed, and the ones that
differ are listed in the `--report` file. `--overwrite cpu_spec.socket` replaces them in that column,
and `--overwrite cpu_memory` replaces all the rows of a table that has several for a part.

- `core/`: record reader, shared parsers (`values.ts`), final names of connectors and ports (`names.ts`), validation and merging (`finalize.ts`), runner.
- `<brand>/index.ts`: lists the files of the brand; `<brand>/<product>.ts` maps one product;
  `<brand>/<brand>.spec.ts` tests it with real records of each layout met in the data.

## Rules

1. **Never guess.** What the source does not say is left out. What it says but has no matching
   value in the schema is reported with `context.issue`, not forced into a close one.
2. **Every key is accounted for**: read, or listed in `record.ignore(...)` when no column exists.
3. A record that is not a part (category page, empty page) returns `null`. A record grouping
   variants (capacities, kits) returns one part for each.
4. `name` is the marketing name, with the revision or capacity when several parts share it. `code_name` is the manufacturer part number when there is one, else
   the model name; it is unique in the whole database, and two different parts must not share it.
   `url` and `image_url` are absolute URLs. `series` is the product line only when the source tells it.

## Conventions

The brands (and the pages of one brand) name the same thing in many ways: every value is saved under one
final name. Values of free text columns (socket, chipset, family, lithography, series...) are normalised too.

| Field                                                      | Convention                                                                                                                                                                                                                                                                                                                                                                                                            |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sockets                                                    | `LGA1700`, `AM5`, `sTR5`: `socket()` and `coolerSockets()`. Compared as plain strings. BGA/PGA names lose their package prefix (`BGA1744`, `PGA988`). Haswell-E and Broadwell-E/EP are `LGA2011-3`, which Intel writes `LGA2011`                                                                                                                                                                                      |
| Graphic card, PSU, fan, radiator size                      | `length` is the long side, `width` the middle one, `height` the thickness. PSU: `width` 150, `height` 86, `length` the depth. Fan: `width` x `length` x thickness `height`                                                                                                                                                                                                                                            |
| Air cooler size                                            | The whole cooler is saved in `radiator_spec`: `height` is the one to fit in a case. The thickness of its fan is `fan_spec.height`                                                                                                                                                                                                                                                                                     |
| Drive bays                                                 | A bay for 2.5" or 3.5" drives counts for both sizes: each count is how many drives of that size fit                                                                                                                                                                                                                                                                                                                   |
| Case size                                                  | `height`, `width` and `length` (the depth)                                                                                                                                                                                                                                                                                                                                                                            |
| Longest graphic card of a case                             | `max_graphic_card_length` is the maximum the source states, with the optional parts left out. A shorter one with them installed is reported                                                                                                                                                                                                                                                                           |
| Frequencies                                                | GHz for processors; a single "core clock" of a graphic card is the boost clock; the highest clock when there are several modes                                                                                                                                                                                                                                                                                        |
| Memory speed                                               | Effective data rate in MT/s (`21 Gbps` is 21000)                                                                                                                                                                                                                                                                                                                                                                      |
| Capacities                                                 | GB with 1 TB = 1024 GB; drives through `driveCapacity()`; `ram_spec.capacity` is the whole kit and `kit` the number of modules                                                                                                                                                                                                                                                                                        |
| Maximum speeds of a range                                  | The highest value for the part ("up to")                                                                                                                                                                                                                                                                                                                                                                              |
| `mainboard_pcie`                                           | Expansion slots only. `width` is the physical slot when stated, `version` the highest supported. `controller` is `Unknown` when the source does not tell it. A slot without version takes the one of its chipset (`core/pcie.ts`), with an issue that tells so; without a known chipset it is only reported                                                                                                           |
| `mainboard_storage`                                        | `M.2 PCIe` for M.2 slots, `SATA` for the ports; one count per connector                                                                                                                                                                                                                                                                                                                                               |
| `mainboard_usb`                                            | Internal headers, one count per header: `Type-C` for a front Type-C header, else `Type-A`                                                                                                                                                                                                                                                                                                                             |
| `mainboard_fan`                                            | One count per header                                                                                                                                                                                                                                                                                                                                                                                                  |
| `mainboard_power`, `psu_connector`                         | 24 pin: `ATX Main 20 + 4 pin`; 8 pin CPU/EPS: `ATX 12V 4 + 4 pin`; 4 pin CPU: `ATX 12V 4 pin`; 6+2 pin PCIe: `PCIe 6 + 2 pin`; 16 pin: `12VHPWR`. Count connectors, not cables                                                                                                                                                                                                                                        |
| `mainboard_fan`                                            | `fanHeader` and `fanPins`: `connector` is `Unknown` when the source does not tell the pins. A header whose fan is not told is reported                                                                                                                                                                                                                                                                                |
| `cpu_memory`, `gpu_memory` types                           | `memoryType`, `graphicMemoryType`: `LPDDR5/x` is two rows, `HBM2e` is `HBM2E`, a graphics `DDR3` of 32 bit chips (`8Mx32`) is `GDDR3`                                                                                                                                                                                                                                                                                 |
| `graphic_card_spec.pcie`                                   | The version the source tells. Cards of the first PCIe chips, whose pages only tell `PCI-E`, take 1, with an issue that tells so                                                                                                                                                                                                                                                                                       |
| Graphic card power                                         | 8 pin: `PCIe 6 + 2 pin`; 16 pin: `12VHPWR`. Mixed connectors do not fit the two columns: report an issue                                                                                                                                                                                                                                                                                                              |
| `external_ports`                                           | Rear ports of a mainboard, front ports of a case. The names come from the `toString` helpers of `ExternalPorts`                                                                                                                                                                                                                                                                                                       |
| USB generation                                             | `usbGeneration()`, by speed because the USB 3 names were changed twice: 5 Gbps (`USB 3.0`, `3.1 Gen 1`, `3.2 Gen 1`) is `3.0`, 10 Gbps (`3.1 Gen 2`, `3.2 Gen 2`) is `3.1`, 20 Gbps (`3.2 Gen 2x2`) is `3.2`, `USB4` is `4`. A bare `USB 3.1` or `USB 3.2` is decided by other evidence of the record, else reported. Thunderbolt 4 and 5 ports are `4`; a Thunderbolt 3 port has the USB generation the source gives |
| HDMI, DisplayPort                                          | Need a version of the enumeration; without one, report an issue                                                                                                                                                                                                                                                                                                                                                       |
| PSU form factor                                            | A standard ATX PSU is `ATX PS/2`; `ATX 3.0` / `ATX12V 2.4` are electrical standards, not form factors                                                                                                                                                                                                                                                                                                                 |
| Aluminium                                                  | `Alluminium`, the spelling of the schema: `metal()`                                                                                                                                                                                                                                                                                                                                                                   |
| Fan bearing, RGB connector                                 | `bearing()` knows the usual synonyms; RGB only when the voltage or pins, or "addressable" / "ARGB" for the 5V one, are stated                                                                                                                                                                                                                                                                                         |
| LAN speed, chipset, RAM and case form factor, modular type | `ethernetSpeed()`, `chipset()` (the bare model: `Z790`), `ramFormFactor()`, `caseFormFactor()`, `modular()`                                                                                                                                                                                                                                                                                                           |
| Port names                                                 | `finalize` only accepts exactly a final name of the port type. The schemas search the name inside the text, so they would accept `Keyboard` or `2 x USB 3.0 Type-A`                                                                                                                                                                                                                                                   |
| PS/2, audio, buttons                                       | `ps2Port()` (a combo port is `Dual PS/2`), `audioPort()` (unnamed jacks have no name), `button()` (Q-Flash Plus, BIOS FlashBack and Flash BIOS are `Flash BIOS Button`)                                                                                                                                                                                                                                               |
| DVI, VGA                                                   | `analogDisplayPort()`: dual-link DVI-D is `DVI-D`, D-Sub is `VGA`, a bare DVI is reported                                                                                                                                                                                                                                                                                                                             |
| Power connectors, fan headers                              | `powerConnector()`, `fanHeader()`: any header given to a pump is `AIO Pump`                                                                                                                                                                                                                                                                                                                                           |
| SSD size, memory cells                                     | `ssdFormFactor()`, `memoryCell()`: `3D TLC` is `TLC`, a bare `3D NAND` is `3D`                                                                                                                                                                                                                                                                                                                                        |
| Texts                                                      | No `®` / `™`, no brand or category word: `Ryzen PRO`, `TSMC 5 nm`, DirectX `12 Ultimate`, OpenGL `4.6`                                                                                                                                                                                                                                                                                                                |
