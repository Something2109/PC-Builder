import { mapRecord } from "../core/run";
import CPU, { joinSockets } from "./cpu";
import GPU from "./gpu";
import { revisedSocket, sockets } from "./socket";
import { apiVersion, familyName, graphicsName, plainName, seriesName } from "./text";

const cpu = (raw: Record<string, unknown>) => mapRecord("Intel", CPU, raw);
const gpu = (raw: Record<string, unknown>) => mapRecord("Intel", GPU, raw);

describe("Intel memory without generation", () => {
  const memory = (types: string) =>
    cpu({
      Model: "Intel® Core™ i3-5005U Processor",
      "Processor Number": "i3-5005U",
      "Memory Types": types,
    }).parts[0].cpu_memory?.map(({ type, speed }) => `${type} ${speed}`);

  it("takes the third one for the speeds that only it has", () => {
    expect(memory("DDR 1333")).toEqual(["DDR3 1333"]);
    expect(memory("DDR3L 1333/1600  LPDDR 1333 /1600")).toEqual(["DDR3 1600", "LPDDR3 1600"]);
  });

  it("does not guess from another speed", () => {
    expect(memory("DDR 800") ?? []).toEqual([]);
  });
});

describe("Intel pages of 2026", () => {
  const page = (id: string, raw: Record<string, unknown>) =>
    cpu({
      url: `https://www.intel.com/content/www/us/en/products/sku/${id}/specifications.html`,
      ...raw,
    });

  it("reads the page, the lithography of the CPU tile and the last level cache", () => {
    const { parts, issues, unread } = page("245690/intel-core-ultra-7-processor-260k", {
      Model: "Intel® Core™ Ultra 7 Processor 260K",
      "Code Name": "Products formerly Arrow Lake",
      "Processor Number": "260K",
      "Overall Peak TOPS (Int8)": "33",
      "CPU Lithography": "TSMC N3B",
      "GPU Lithography": "TSMC N5P",
      Cache: "30 MB Intel® Smart Cache",
      "Total L2 Cache": "36 MB",
      "Recommended Customer Price": "$299.00",
      "All Core Turbo Frequency": "2.8 GHz",
      "GPU Peak TOPS (Int8)": "8",
      "NPU Peak TOPS (Int8)": "13",
      "Mobile Industry Processor Interface (MIPI)": "CPhy & DPhy",
      "# of MIPI Lanes & Ports": "6 Lanes & 3 Ports",
      "Sockets Supported": "FCLGA1851",
    });
    expect(parts[0]).toMatchObject({
      url: "https://www.intel.com/content/www/us/en/products/sku/245690/intel-core-ultra-7-processor-260k/specifications.html",
      cpu_spec: { lithography: "TSMC N3B", socket: "LGA1851" },
      processor_cache: { L2_cache: 36, L3_cache: 30 },
    });
    expect(issues).toEqual([]);
    expect(unread).toEqual([]);
  });

  it("knows the level of the cache of the new cores", () => {
    const levels = (codeName: string, Cache: string, l2?: string) =>
      page("1/x", {
        Model: "Intel® Xeon® 698X Processor",
        "Code Name": `Products formerly ${codeName}`,
        Cache,
        "Total L2 Cache": l2,
      }).parts[0].processor_cache;
    expect(levels("Panther Lake", "18 MB Intel® Smart Cache")).toEqual({ L3_cache: 18 });
    expect(levels("Granite Rapids-D", "160 MB")).toEqual({ L3_cache: 160 });
    expect(levels("Clearwater Forest", "576 MB")).toEqual({ L3_cache: 576 });
    expect(levels("Twin Lake", "6 MB Intel® Smart Cache")).toEqual({ L3_cache: 6 });
    // The page gives the same amount for both
    expect(levels("Grand Ridge", "24 MB", "24 MB")).toEqual({ L2_cache: 24 });
  });

  it("knows the level when the page of a new processor has no code name", () => {
    const levels = (Model: string, Cache: string) =>
      page("1/x", { Model, Cache }).parts[0].processor_cache;
    expect(levels("Intel® Core™ Ultra 5 processor 336HRE", "18 MB Intel® Smart Cache")).toEqual({
      L3_cache: 18,
    });
    expect(levels("Intel® Xeon® 6268P-B processor", "48 MB")).toEqual({ L3_cache: 48 });
    expect(levels("Intel® Processor X", "4 MB")?.L3_cache).toBeUndefined();
  });

  it("tells the new processors from the Celerons with the same number", () => {
    const code = (name: string, number: string) =>
      page("1/x", { Model: name, "Processor Number": number }).parts[0].code_name;
    expect(code("Intel® Core™ 7 processor 360", "360")).toBe("Core 7 360");
    expect(code("Intel® Celeron® D Processor 360", "360")).toBe("Celeron D 360");
    for (const number of ["315", "320", "325", "350", "355", "365"]) {
      expect(code(`Intel® Core™ Ultra 5 Processor ${number}`, number)).toBe(
        `Core Ultra 5 ${number}`
      );
    }
  });

  it("reads the sockets separated by commas", () => {
    const context = { issue: jest.fn() };
    expect(sockets("FCBGA1356,FC-BGA1356", context)).toBe("BGA1356");
    expect(context.issue).not.toHaveBeenCalled();
    expect(sockets("FCBGA1023, PPGA988", context)).toBe("BGA1023, PGA988");
  });

  it("leaves the package out of the name of a processor listed for each one", () => {
    const { parts } = page("71670/intel-core-i73632qm-processor", {
      Model: "Intel® Core™ i7-3632QM Processor (6M Cache, up to 3.20 GHz) BGA",
      "Processor Number": "i7-3632QM",
    });
    expect(parts[0]).toMatchObject({
      name: "Intel Core i7-3632QM Processor",
      code_name: "i7-3632QM",
    });
  });
});

describe("Intel processors", () => {
  it("maps a hybrid processor, with a row for each kind of core and of memory", () => {
    const { parts, issues } = cpu({
      Model: "Intel® Core™ i9-12900KF Processor",
      "Product Collection": "12th Generation Intel® Core™ i9 Processors",
      "Code Name": "Products formerly Alder Lake",
      "Processor Number": "i9-12900KF",
      Lithography: "Intel 7",
      "Total Cores": "16",
      "# of Performance-cores": "8",
      "# of Efficient-cores": "8",
      "Total Threads": "24",
      "Max Turbo Frequency": "5.20 GHz",
      "Performance-core Max Turbo Frequency": "5.10 GHz",
      "Efficient-core Max Turbo Frequency": "3.90 GHz",
      "Performance-core Base Frequency": "3.20 GHz",
      "Efficient-core Base Frequency": "2.40 GHz",
      Cache: "30 MB Intel® Smart Cache",
      "Total L2 Cache": "14 MB",
      "Processor Base Power": "125 W",
      "Launch Date": "Q4'21",
      "Max Memory Size (dependent on memory type)": "128 GB",
      "Memory Types": "Up to DDR5 4800 MT/s Up to DDR4 3200 MT/s",
      "Max # of Memory Channels": "2",
      "Max Memory Bandwidth": "76.8 GB/s",
      "Sockets Supported": "FCLGA1700",
      "Intel® Hyper-Threading Technology ‡": "Yes",
    });

    expect(parts).toEqual([
      {
        part: "cpu",
        name: "Intel Core i9-12900KF Processor",
        code_name: "i9-12900KF",
        brand: "Intel",
        series: "12th Generation Core",
        launch_date: new Date("2021-10-01"),
        cpu_spec: {
          family: "Core i9",
          socket: "LGA1700",
          total_cores: 16,
          total_threads: 24,
          lithography: "Intel 7",
        },
        cpu_performance: {
          base_frequency: 3.2,
          turbo_frequency: 5.2,
          tdp: 125,
        },
        cpu_core_config: [
          {
            name: "Performance-core",
            count: 8,
            base_frequency: 3.2,
            turbo_frequency: 5.1,
          },
          {
            name: "Efficient-core",
            count: 8,
            base_frequency: 2.4,
            turbo_frequency: 3.9,
          },
        ],
        cpu_memory: [
          {
            type: "DDR5",
            speed: 4800,
            capacity: 128,
            channel_count: 2,
            bandwidth: 76.8,
          },
          {
            type: "DDR4",
            speed: 3200,
            channel_count: 2,
          },
        ],
        processor_cache: {
          L2_cache: 14,
          L3_cache: 30,
        },
      },
    ]);
    expect(issues).toEqual([]);
  });

  it("maps low power efficient cores, and integrated graphics under their name", () => {
    const { parts, issues } = cpu({
      Model: "Intel® Core™ Ultra 7 Processor 165UL",
      "Product Collection": "Intel® Core™ Ultra processors (Series 1)",
      "Code Name": "Products formerly Meteor Lake",
      "Processor Number": "165UL",
      "Physical Core Count": "12",
      "# of Performance-cores": "2",
      "# of Efficient-cores": "8",
      "# of Low Power Efficient-cores": "2",
      "Total Threads": "14",
      "Max Turbo Frequency": "4.9 GHz",
      "Performance-core Max Turbo Frequency": "4.9 GHz",
      "Efficient-core Max Turbo Frequency": "3.8 GHz",
      "Low Power Efficient-core Max Turbo Frequency": "2.1 GHz",
      "Performance-core Base Frequency": "1.7 GHz",
      "Efficient-core Base Frequency": "1.2 GHz",
      "Low Power Efficient-core Base Frequency": "700 MHz",
      Cache: "12 MB",
      "Processor Base Power": "15 W",
      "Launch Date": "Q2'24",
      "Max Memory Size (dependent on memory type)": "96 GB",
      "Memory Types": "Up to DDR5 5600 MT/s",
      "Max # of Memory Channels": "2",
      "GPU Name‡": "Intel® Graphics",
      "Graphics Max Dynamic Frequency": "2 GHz",
      "Xe-cores": "4",
      "DirectX* Support": "12.2",
      "OpenGL* Support": "4.6",
      "OpenCL* Support": "3.0",
      "Sockets Supported": "FCLGA1851",
      "Intel® Hyper-Threading Technology ‡": "Yes",
    });

    expect(parts).toEqual([
      {
        part: "cpu",
        name: "Intel Core Ultra 7 Processor 165UL",
        code_name: "165UL",
        brand: "Intel",
        series: "Core Ultra (Series 1)",
        launch_date: new Date("2024-04-01"),
        cpu_spec: {
          family: "Core Ultra 7",
          socket: "LGA1851",
          total_cores: 12,
          total_threads: 14,
        },
        cpu_performance: {
          base_frequency: 1.7,
          turbo_frequency: 4.9,
          tdp: 15,
        },
        cpu_core_config: [
          {
            name: "Performance-core",
            count: 2,
            base_frequency: 1.7,
            turbo_frequency: 4.9,
          },
          {
            name: "Efficient-core",
            count: 8,
            base_frequency: 1.2,
            turbo_frequency: 3.8,
          },
          {
            name: "Low Power Efficient-core",
            count: 2,
            base_frequency: 0.7,
            turbo_frequency: 2.1,
          },
        ],
        cpu_memory: [
          {
            type: "DDR5",
            speed: 5600,
            capacity: 96,
            channel_count: 2,
          },
        ],
        gpu_spec: {
          family: "Intel Graphics",
          core_count: 4,
        },
        gpu_performance: {
          boost_frequency: 2,
        },
        gpu_feature: {
          DirectX: "12 Ultimate",
          OpenGL: "4.6",
          OpenCL: "3.0",
        },
        processor_cache: {
          L3_cache: 12,
        },
      },
    ]);
    expect(issues).toEqual([]);
  });

  it("saves every memory type of the cell, and both of `LPDDR5/x`", () => {
    const { parts, issues } = cpu({
      Model: "Intel® Core™ i7-1365UE Processor",
      "Product Collection": "13th Generation Intel® Core™ i7 Processors",
      "Code Name": "Products formerly Raptor Lake",
      "Processor Number": "i7-1365UE",
      Lithography: "Intel 7",
      "Total Cores": "10",
      "# of Performance-cores": "2",
      "# of Efficient-cores": "8",
      "Total Threads": "12",
      "Max Turbo Frequency": "4.90 GHz",
      "Performance-core Max Turbo Frequency": "4.90 GHz",
      "Efficient-core Max Turbo Frequency": "3.70 GHz",
      "Processor Base Frequency": "1.70 GHz",
      Cache: "12 MB Intel® Smart Cache",
      "Processor Base Power": "15 W",
      TDP: "15 W",
      "Launch Date": "Q1'23",
      "Max Memory Size (dependent on memory type)": "96 GB",
      "Memory Types":
        "Up to DDR5 5200 MT/s Up to DDR4 3200 MT/s Up to LPDDR5/x 6400 MT/s Up to LPDDR4x 4267 MT/s",
      "Max # of Memory Channels": "2",
      "GPU Name‡": "Intel® Iris® Xe Graphics eligible",
      "Graphics Max Dynamic Frequency": "1.30 GHz",
      "Execution Units": "96",
      "DirectX* Support": "12.1",
      "OpenGL* Support": "4.6",
      "OpenCL* Support": "3.0",
      "Sockets Supported": "FCBGA1744",
      "Intel® Hyper-Threading Technology ‡": "Yes",
    });

    expect(parts).toEqual([
      {
        part: "cpu",
        name: "Intel Core i7-1365UE Processor",
        code_name: "i7-1365UE",
        brand: "Intel",
        series: "13th Generation Core",
        launch_date: new Date("2023-01-01"),
        cpu_spec: {
          family: "Core i7",
          socket: "BGA1744",
          total_cores: 10,
          total_threads: 12,
          lithography: "Intel 7",
        },
        cpu_performance: {
          base_frequency: 1.7,
          turbo_frequency: 4.9,
          tdp: 15,
        },
        cpu_core_config: [
          {
            name: "Performance-core",
            count: 2,
            turbo_frequency: 4.9,
          },
          {
            name: "Efficient-core",
            count: 8,
            turbo_frequency: 3.7,
          },
        ],
        cpu_memory: [
          {
            type: "DDR5",
            speed: 5200,
            capacity: 96,
            channel_count: 2,
          },
          {
            type: "DDR4",
            speed: 3200,
            channel_count: 2,
          },
          { type: "LPDDR5", speed: 6400, channel_count: 2 },
          { type: "LPDDR5X", speed: 6400, channel_count: 2 },
          { type: "LPDDR4X", speed: 4267, channel_count: 2 },
        ],
        gpu_spec: {
          family: "Iris Xe Graphics",
          execution_unit: 96,
        },
        gpu_performance: {
          boost_frequency: 1.3,
        },
        gpu_feature: {
          DirectX: "12.1",
          OpenGL: "4.6",
          OpenCL: "3.0",
        },
        processor_cache: {
          L3_cache: 12,
        },
      },
    ]);
    expect(issues).toEqual([]);
  });

  it("gives each type of a memory cell its own speed, capacity and channels", () => {
    const { parts, issues } = cpu({
      Model: "Intel Atom® x6425E Processor",
      "Product Collection": "Intel Atom® Processor X Series",
      "Code Name": "Products formerly Elkhart Lake",
      "Processor Number": "6425E",
      Lithography: "10 nm",
      "Total Threads": "4",
      "Burst Frequency": "3.00 GHz",
      "Processor Base Frequency": "2.00 GHz",
      Cache: "1.5 MB L2 Cache",
      TDP: "12 W",
      "Launch Date": "Q1'21",
      "Max Memory Size (dependent on memory type)": "32 GB",
      "Memory Types":
        "4x32 LPDDR4/x 3733MT/s Max (8GB |  16GB @3200MT/s) / 2x64 DDR4 3200MT/s Max 32GB LPDDR4/x & DDR4 with In Band ECC",
      "Max # of Memory Channels": "4",
      "Max Memory Bandwidth": "59.7 GB/s",
      "GPU Name‡": "Intel® UHD Graphics for 10th Gen Intel® Processors",
      "Graphics Base Frequency": "500 MHz",
      "Graphics Burst Frequency": "750 MHz",
      "Execution Units": "32",
      "DirectX* Support": "Yes",
      "OpenGL* Support": "Yes",
      "OpenCL* Support": "Yes",
      "Sockets Supported": "FCBGA1493",
      "Intel® Hyper-Threading Technology ‡": "No",
    });

    expect(parts).toEqual([
      {
        part: "cpu",
        name: "Intel Atom x6425E Processor",
        code_name: "6425E",
        brand: "Intel",
        series: "Atom",
        launch_date: new Date("2021-01-01"),
        cpu_spec: {
          family: "Atom",
          socket: "BGA1493",
          total_threads: 4,
          lithography: "10 nm",
        },
        cpu_performance: {
          base_frequency: 2,
          turbo_frequency: 3,
          tdp: 12,
        },
        cpu_memory: [
          {
            type: "LPDDR4",
            speed: 3733,
            capacity: 16,
            channel_count: 4,
            bandwidth: 59.7,
          },
          { type: "LPDDR4X", speed: 3733, capacity: 16, channel_count: 4, bandwidth: 59.7 },
          {
            type: "DDR4",
            speed: 3200,
            capacity: 32,
            channel_count: 2,
          },
        ],
        gpu_spec: {
          family: "UHD Graphics for 10th Generation",
          execution_unit: 32,
        },
        gpu_performance: {
          base_frequency: 0.5,
          boost_frequency: 0.75,
        },
        processor_cache: {
          L2_cache: 1.5,
        },
      },
    ]);
    expect(issues).toEqual([
      { field: "gpu_feature.DirectX", reason: "support without version", value: "Yes" },
      { field: "gpu_feature.OpenGL", reason: "support without version", value: "Yes" },
      { field: "gpu_feature.OpenCL", reason: "support without version", value: "Yes" },
    ]);
  });

  it("joins the BGA and the PGA record of a processor, and reads DDR3L as DDR3", () => {
    const bga = {
      Model: "Intel® Core™ i5-3230M Processor",
      "Product Collection": "Legacy Intel® Core™ Processors",
      "Code Name": "Products formerly Ivy Bridge",
      "Processor Number": "i5-3230M",
      Lithography: "22 nm",
      "Total Cores": "2",
      "Total Threads": "4",
      "Max Turbo Frequency": "3.20 GHz",
      "Processor Base Frequency": "2.60 GHz",
      Cache: "3 MB Intel® Smart Cache",
      TDP: "35 W",
      "Launch Date": "Q1'13",
      "Max Memory Size (dependent on memory type)": "32 GB",
      "Memory Types": "DDR3/L/-RS 1333/1600",
      "Max # of Memory Channels": "2",
      "Max Memory Bandwidth": "25.6 GB/s",
      "GPU Name‡": "Intel® HD Graphics 4000",
      "Graphics Base Frequency": "650 MHz",
      "Graphics Max Dynamic Frequency": "1.10 GHz",
      "Sockets Supported": "FCBGA1023",
      "Intel® Hyper-Threading Technology ‡": "Yes",
    };
    const other = { ...bga, "Processor Number": "i5-3340M" };
    const joined = joinSockets([bga, other, { ...bga, "Sockets Supported": "PPGA988" }]);
    expect(joined).toEqual([{ ...bga, "Sockets Supported": "FCBGA1023 | PPGA988" }, other]);
    const { parts, issues } = cpu(joined[0]);

    expect(parts).toEqual([
      {
        part: "cpu",
        name: "Intel Core i5-3230M Processor",
        code_name: "i5-3230M",
        brand: "Intel",
        series: "Core",
        launch_date: new Date("2013-01-01"),
        cpu_spec: {
          family: "Core i5",
          socket: "BGA1023, PGA988",
          total_cores: 2,
          total_threads: 4,
          lithography: "22 nm",
        },
        cpu_performance: {
          base_frequency: 2.6,
          turbo_frequency: 3.2,
          tdp: 35,
        },
        cpu_memory: [
          {
            type: "DDR3",
            speed: 1600,
            capacity: 32,
            channel_count: 2,
            bandwidth: 25.6,
          },
        ],
        gpu_spec: {
          family: "HD Graphics 4000",
        },
        gpu_performance: {
          base_frequency: 0.65,
          boost_frequency: 1.1,
        },
        processor_cache: {
          L3_cache: 3,
        },
      },
    ]);
    expect(issues.map(({ field }) => field)).toEqual(["cpu_spec.socket"]);
  });

  it("maps a server processor", () => {
    const { parts, issues } = cpu({
      Model: "Intel® Xeon® Processor X5560",
      "Product Collection": "Legacy Intel® Xeon® Processors",
      "Code Name": "Products formerly Nehalem EP",
      "Processor Number": "X5560",
      Lithography: "45 nm",
      "Total Cores": "4",
      "Total Threads": "8",
      "Max Turbo Frequency": "3.20 GHz",
      "Processor Base Frequency": "2.80 GHz",
      Cache: "8 MB Intel® Smart Cache",
      TDP: "95 W",
      "Launch Date": "Q1'09",
      "Max Memory Size (dependent on memory type)": "144 GB",
      "Memory Types": "DDR3 800/1066/1333",
      "Max # of Memory Channels": "3",
      "Max Memory Bandwidth": "32 GB/s",
      "Sockets Supported": "FCLGA1366",
      "Intel® Hyper-Threading Technology ‡": "Yes",
    });

    expect(parts).toEqual([
      {
        part: "cpu",
        name: "Intel Xeon Processor X5560",
        code_name: "X5560",
        brand: "Intel",
        series: "Xeon",
        launch_date: new Date("2009-01-01"),
        cpu_spec: {
          family: "Xeon",
          socket: "LGA1366",
          total_cores: 4,
          total_threads: 8,
          lithography: "45 nm",
        },
        cpu_performance: {
          base_frequency: 2.8,
          turbo_frequency: 3.2,
          tdp: 95,
        },
        cpu_memory: [
          {
            type: "DDR3",
            speed: 1333,
            capacity: 144,
            channel_count: 3,
            bandwidth: 32,
          },
        ],
        processor_cache: {
          L3_cache: 8,
        },
      },
    ]);
    expect(issues).toEqual([]);
  });

  it("names a processor without number after its model, and reports several sockets", () => {
    const { parts, issues } = cpu({
      Model: "Intel® Xeon® Processor 2.40 GHz, 512K Cache, 533 MHz FSB",
      "Product Collection": "Legacy Intel® Xeon® Processors",
      "Code Name": "Products formerly Prestonia",
      Lithography: "130 nm",
      "Total Cores": "1",
      "Processor Base Frequency": "2.40 GHz",
      Cache: "512 KB L2 Cache",
      TDP: "65 W",
      "Launch Date": "Q4'02",
      "Sockets Supported": "PPGA603 | PPGA604",
      "Intel® Hyper-Threading Technology ‡": "Yes",
    });

    expect(parts).toEqual([
      {
        part: "cpu",
        name: "Intel Xeon Processor 2.40 GHz, 512K Cache, 533 MHz FSB",
        code_name: "Xeon 2.40 GHz, 512K Cache, 533 MHz FSB",
        brand: "Intel",
        series: "Xeon",
        launch_date: new Date("2002-10-01"),
        cpu_spec: {
          family: "Xeon",
          socket: "PGA603, PGA604",
          total_cores: 1,
          lithography: "130 nm",
        },
        cpu_performance: {
          base_frequency: 2.4,
          tdp: 65,
        },
        processor_cache: {
          L2_cache: 0.5,
        },
      },
    ]);
    expect(issues).toEqual([
      {
        field: "cpu_spec.socket",
        reason: "several sockets in one column",
        value: "PGA603, PGA604",
      },
    ]);
  });

  it("uses the model when several processors share a number", () => {
    const { parts, issues } = cpu({
      Model: "Intel® Celeron® D Processor 330",
      "Product Collection": "Legacy Intel® Celeron® Processor",
      "Code Name": "Products formerly Prescott",
      "Processor Number": "330",
      Lithography: "90 nm",
      "Processor Base Frequency": "2.66 GHz",
      Cache: "256 KB L2 Cache",
      TDP: "73 W",
      "Launch Date": "Q4'04",
      "Sockets Supported": "PPGA478",
      "Intel® Hyper-Threading Technology ‡": "No",
    });

    expect(parts).toEqual([
      {
        part: "cpu",
        name: "Intel Celeron D Processor 330",
        code_name: "Celeron D 330",
        brand: "Intel",
        series: "Celeron",
        launch_date: new Date("2004-10-01"),
        cpu_spec: {
          family: "Celeron D",
          socket: "PGA478",
          lithography: "90 nm",
        },
        cpu_performance: {
          base_frequency: 2.66,
          tdp: 73,
        },
        processor_cache: {
          L2_cache: 0.25,
        },
      },
    ]);
    expect(issues).toEqual([]);
  });

  it("keeps the integrated graphics of a package with a Radeon chip", () => {
    const { parts, issues } = cpu({
      Model: "Intel® Core™ i7-8809G Processor with Radeon™ RX Vega M GH graphics",
      "Product Collection": "8th Generation Intel® Core™ i7 Processors",
      "Code Name": "Products formerly Kaby Lake G",
      "Processor Number": "i7-8809G",
      Lithography: "14 nm",
      "Total Cores": "4",
      "Total Threads": "8",
      "Max Turbo Frequency": "4.20 GHz",
      "Processor Base Frequency": "3.10 GHz",
      Cache: "8 MB",
      "Launch Date": "Q1'18",
      Description: "100W Package TDP",
      "Max Memory Size (dependent on memory type)": "64 GB",
      "Memory Types": "DDR4-2400",
      "Max # of Memory Channels": "2",
      "Max Memory Bandwidth": "37.5 GB/s",
      "GPU Name‡": "Intel® HD Graphics 630",
      "Graphics Base Frequency": "350 MHz",
      "Graphics Max Dynamic Frequency": "1.10 GHz",
      "DirectX* Support": "12",
      "OpenGL* Support": "4.5",
      "Graphics Name‡": "Radeon™ RX Vega M GH Graphics",
      "Graphics Max Dynamic Clock": "1190 MHz",
      "Graphics Base Clock": "1063 MHz",
      "Compute Units": "24",
      "Graphics Memory Bandwidth": "204.8 GB/s",
      "Graphics Memory Interface": "1024 bit",
      "Vulkan*  Support": "1",
      "Sockets Supported": "FCBGA2270",
      "Intel® Hyper-Threading Technology ‡": "Yes",
    });

    expect(parts).toEqual([
      {
        part: "cpu",
        name: "Intel Core i7-8809G Processor with Radeon RX Vega M GH graphics",
        code_name: "i7-8809G",
        brand: "Intel",
        series: "8th Generation Core",
        launch_date: new Date("2018-01-01"),
        cpu_spec: {
          family: "Core i7",
          socket: "BGA2270",
          total_cores: 4,
          total_threads: 8,
          lithography: "14 nm",
        },
        cpu_performance: {
          base_frequency: 3.1,
          turbo_frequency: 4.2,
          tdp: 100,
        },
        cpu_memory: [
          {
            type: "DDR4",
            speed: 2400,
            capacity: 64,
            channel_count: 2,
            bandwidth: 37.5,
          },
        ],
        gpu_spec: {
          family: "HD Graphics 630",
        },
        gpu_performance: {
          base_frequency: 0.35,
          boost_frequency: 1.1,
        },
        gpu_feature: {
          DirectX: "12",
          OpenGL: "4.5",
        },
        processor_cache: {
          L3_cache: 8,
        },
      },
    ]);
    expect(issues).toEqual([
      {
        field: "gpu_spec",
        reason: "second graphics unit of the package",
        value: "Radeon™ RX Vega M GH Graphics, 24, 1063 MHz, 1190 MHz, 1",
      },
    ]);
  });

  it("normalises the family, the series and the socket of an old Pentium 4", () => {
    const { parts, issues } = cpu({
      Model: "Intel® Pentium® 4 Processor 651 supporting HT Technology",
      "Product Collection": "Legacy Intel® Pentium® Processor",
      "Code Name": "Products formerly Cedarmill",
      "Processor Number": "651",
      Lithography: "65 nm",
      "Processor Base Frequency": "3.40 GHz",
      Cache: "2 MB L2 Cache",
      TDP: "86 W",
      "Launch Date": "Q2'06",
      "Sockets Supported": "LGA775 | PLGA775",
      "Intel® Hyper-Threading Technology ‡": "Yes",
    });

    expect(parts).toEqual([
      {
        part: "cpu",
        name: "Intel Pentium 4 Processor 651 supporting HT Technology",
        code_name: "651",
        brand: "Intel",
        series: "Pentium",
        launch_date: new Date("2006-04-01"),
        cpu_spec: {
          family: "Pentium 4",
          socket: "LGA775",
          lithography: "65 nm",
        },
        cpu_performance: {
          base_frequency: 3.4,
          tdp: 86,
        },
        processor_cache: {
          L2_cache: 2,
        },
      },
    ]);
    expect(issues).toEqual([]);
  });

  it("skips what is not a processor", () => {
    const { parts, issues, skipped } = cpu({
      Model: "Gen 3 Intel® Movidius™ 3700VC VPU",
      "Product Collection": "Intel® Movidius™ VPU",
      "Code Name": "Products formerly Keem Bay",
      "Processor Number": "3700VC",
      Lithography: "12 nm",
      "Processor Base Frequency": "700 MHz",
      "Launch Date": "Q1'23",
    });

    expect(parts).toEqual([]);
    expect(issues).toEqual([]);
    expect(skipped).toBe(true);
  });
});

describe("Intel graphics", () => {
  it("maps a desktop card", () => {
    const { parts, issues } = gpu({
      Name: "Intel Arc A770 (16GB)",
      "Model Number": "A770",
      Microarchitecture: "Xe HPG",
      "Lithography Type": "TSMC N6",
      "Launch Date": "Q3'22",
      "Xe-cores": "32",
      "Ray Tracing Units": "32",
      "Intel Xe Matrix Extensions (Intel XMX) Engines": "512",
      "Xe Vector Engines": "512",
      "Graphics Clock": "2100 MHz",
      TBP: "225 W",
      "Memory Size": "16 GB",
      "Memory Type": "GDDR6",
      "Graphics Memory Interface": "256 bit",
      "Graphics Memory Bandwidth": "560 GB/s",
      "Graphics Memory Speed": "17.5 Gbps",
      "DirectX* Support": "DirectX 12 Ultimate",
      "Vulkan*  Support": "1.3",
      "OpenGL* Support": "Up to 4.6",
      "OpenCL* Support": "3",
    });

    expect(parts).toEqual([
      {
        part: "gpu",
        name: "Intel Arc A770 (16GB)",
        code_name: "A770 (16GB)",
        brand: "Intel",
        launch_date: new Date("2022-07-01"),
        gpu_spec: {
          family: "Xe HPG",
          core_count: 32,
          execution_unit: 512,
          ray_tracing: 32,
          tensor: 512,
        },
        gpu_performance: {
          boost_frequency: 2.1,
          tdp: 225,
        },
        gpu_memory: {
          type: "GDDR6",
          speed: 17500,
          capacity: 16,
          bandwidth: 560,
          bus_width: 256,
        },
        gpu_feature: {
          DirectX: "12 Ultimate",
          OpenGL: "4.6",
          OpenCL: "3.0",
          Vulkan: "1.3",
        },
      },
    ]);
    expect(issues).toEqual([]);
  });

  it("reports a range of capacities", () => {
    const { parts, issues } = gpu({
      Name: "Intel Arc A530M",
      "Model Number": "A530M",
      Microarchitecture: "Xe HPG",
      "Lithography Type": "TSMC N6",
      "Launch Date": "Q3'23",
      "Xe-cores": "12",
      "Ray Tracing Units": "12",
      "Intel Xe Matrix Extensions (Intel XMX) Engines": "192",
      "Execution Units": "192",
      "Graphics Clock": "1200 MHz",
      TGP: "65W - 95W",
      Memory: "4-8GB",
      "Memory Type": "GDDR6",
      "Graphics Memory Interface": "128 bit",
      "Graphics Memory Bandwidth": "224 GB/s",
      "DirectX* Support": "DirectX 12 Ultimate",
      "Vulkan*  Support": "1.3",
      "OpenGL* Support": "Up to 4.6",
      "OpenCL* Support": "3",
    });

    expect(parts).toEqual([
      {
        part: "gpu",
        name: "Intel Arc A530M",
        code_name: "A530M",
        brand: "Intel",
        launch_date: new Date("2023-07-01"),
        gpu_spec: {
          family: "Xe HPG",
          core_count: 12,
          execution_unit: 192,
          ray_tracing: 12,
          tensor: 192,
        },
        gpu_performance: {
          boost_frequency: 1.2,
          tdp: 95,
        },
        gpu_memory: {
          type: "GDDR6",
          bandwidth: 224,
          bus_width: 128,
        },
        gpu_feature: {
          DirectX: "12 Ultimate",
          OpenGL: "4.6",
          OpenCL: "3.0",
          Vulkan: "1.3",
        },
      },
    ]);
    expect(issues).toEqual([
      { field: "gpu_memory.capacity", reason: "range of capacities", value: "4-8GB" },
    ]);
  });
});

describe("names of Intel", () => {
  it.each([
    ["Intel® Xeon® Processor E3-1285 v6", "E3-1285V6", "E3-1285 v6"],
    ["Intel® Xeon® Processor E3-1230L v3", "E3-1230Lv3", "E3-1230L v3"],
    ["Intel® Core™2 Duo Processor E6300", "E6300", "Core 2 Duo E6300"],
    ["Intel® Pentium® 4 Processor 550 supporting HT Technology", "550", "Pentium 4 550"],
  ])("code name of %s", (model, number, name) => {
    const { parts } = cpu({ Model: model, "Processor Number": number });
    expect(parts[0].code_name).toBe(name);
  });

  it.each([
    ["Intel® Core™ i5 processors (14th gen)", "14th Generation Core"],
    ["13th Generation Intel® Core™ i5 Processors", "13th Generation Core"],
    ["4th Generation Intel® Core™ i3 Processors", "4th Generation Core"],
    ["1st Generation Intel® Core™ i7 Processors", "1st Generation Core"],
    ["12th Generation Intel® Core™ i9 Processors", "12th Generation Core"],
    ["2nd Gen Intel® Xeon® Scalable Processors", "2nd Generation Xeon Scalable"],
    ["Intel® Core™ processors (Series 1)", "Core (Series 1)"],
    ["Intel® Core™ Ultra processors (Series 1)", "Core Ultra (Series 1)"],
    ["Legacy Intel® Core™ Processors", "Core"],
    ["Intel® Core™ X-series Processors", "Core X Series"],
    ["Intel® Xeon® Processor E5 v3 Family", "Xeon E5 v3"],
    ["Intel® Xeon® Processor E3 v5 Family", "Xeon E3 v5"],
    ["Intel® Xeon® Processor D Family", "Xeon D"],
    ["Intel® Xeon® Processor W Family", "Xeon W"],
    ["Intel® Xeon® Processor E Family", "Xeon E"],
    ["Legacy Intel® Xeon® Processors", "Xeon"],
    ["Intel® Xeon® 6 Processors", "Xeon 6"],
    ["Intel® Xeon® Scalable Processors", "Xeon Scalable"],
    ["Intel® Xeon® CPU Max Series", "Xeon Max Series"],
    ["Intel® Xeon Phi™ x200 Product Family", "Xeon Phi"],
    ["Intel Atom® Processor C Series", "Atom"],
    ["Intel Atom® Processor X Series", "Atom"],
    ["Legacy Intel® Celeron® Processor", "Celeron"],
    ["Intel® Celeron® Processor N Series", "Celeron"],
    ["Intel® Pentium® Gold Processor Series", "Pentium"],
    ["Intel® Pentium® Silver Processor Series", "Pentium"],
    ["Intel® Pentium® Processor G Series", "Pentium"],
    ["Intel® Pentium® Processor N Series", "Pentium"],
    ["Intel® Pentium® Processor J Series", "Pentium"],
    ["Intel® Pentium® Processor D Series", "Pentium"],
    ["Intel® Pentium® Processor 5000 Series", "Pentium"],
    ["Intel® Itanium® Processor 9300 Series", "Itanium"],
    ["Intel® Itanium® Processor 9500 Series", "Itanium"],
    ["Intel® Processor U-series", "Intel Processor U Series"],
  ])("series %s is %s", (text, name) => {
    expect(seriesName(plainName(text))).toBe(name);
  });

  it.each([
    ["Intel Core2 Duo Processor P7570", "Core 2 Duo"],
    ["Intel Core Ultra 7 Processor 155HL", "Core Ultra 7"],
    ["Intel Core 7 processor 150HL", "Core 7"],
    ["Intel Core M-5Y10c Processor", "Core M"],
    ["Intel Xeon w7-2495X Processor", "Xeon W"],
    ["Intel Xeon Processor E5-2450", "Xeon E5"],
    ["Intel Xeon Processor E5405", "Xeon"],
    ["Mobile Intel Pentium 4 Processor - M 2.20 GHz, 512K Cache, 400 MHz FSB", "Pentium 4-M"],
    ["Intel Processor N97", "Intel Processor"],
  ])("family of %s is %s", (model, name) => {
    expect(familyName(model)).toBe(name);
  });

  it.each([
    ["Intel® UHD Graphics for 10th Gen Intel® Processors", "UHD Graphics for 10th Generation"],
    ["Intel® Iris® Xe Graphics eligible", "Iris Xe Graphics"],
    ["Intel® Graphics", "Intel Graphics"],
  ])("graphics %s is %s", (text, name) => {
    expect(graphicsName(text)).toBe(name);
  });

  it.each([
    ["FCPGA988 | PPGA988", "PGA988"],
    ["PLGA775", "LGA775"],
    ["FC-BGA1356 | FPBGA1356", "BGA1356"],
    ["PLGA478 | PPGA478", "PGA478"],
  ])("socket %s is %s", (text, name) => {
    const issue = jest.fn();
    expect(sockets(text, { issue })).toBe(name);
    expect(issue).not.toHaveBeenCalled();
  });

  it.each([
    ["3", "3.0"],
    ["11.2/12", "12"],
    ["DirectX 12 Ultimate", "12 Ultimate"],
  ])("version %s is %s", (text, name) => {
    expect(apiVersion(text)).toBe(name);
  });
});

describe("revisedSocket", () => {
  it("tells LGA2011-3 from LGA2011 by the generation", () => {
    expect(revisedSocket("LGA2011", "Broadwell E", "Core X-series Processors")).toBe("LGA2011-3");
    expect(revisedSocket("LGA2011", "Haswell", "Xeon Processor E5 v3 Family")).toBe("LGA2011-3");
    expect(revisedSocket("LGA2011", "Ivy Bridge EP", "Xeon Processor E5 v2 Family")).toBe(
      "LGA2011"
    );
    expect(revisedSocket("LGA2011", "Haswell", "Xeon Processor E7 v3 Family")).toBe("LGA2011");
  });
});
