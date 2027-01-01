import { mapRecord } from "../core/run";
import CPU from "./cpu";
import GPU from "./gpu";

const cpu = (raw: Record<string, unknown>) => mapRecord("AMD", CPU, raw);
const gpu = (raw: Record<string, unknown>) => mapRecord("AMD", GPU, raw);

describe("AMD processors", () => {
  it("maps an embedded processor, with one memory row for each DDR type", () => {
    const { parts, issues, unread } = cpu({
      Name: "RX-421ND",
      Family: "Embedded R-Series",
      Series: "R-Series SOC",
      "Processor Type": "SOC",
      OPN: "RE421NAAY43KA",
      "CPU Type": "Excavator",
      Infrastructure: "FP4",
      "CPU Base Freq.": "2.1 GHz",
      "CPU Max Freq.": "3.4 GHz",
      "# of CPU Cores": 4,
      "Total L2 Cache": "2 MB",
      TDP: "12-35W",
      "GPU Brand": "R7",
      "GPU Max": "800 MHz",
      "GPU CU": 8,
      "Memory Type": "DDR3-2133 , DDR4-2400",
      "Memory Controller": "Dual Channel w/ECC",
      "PCIe Lanes": "8L Gen3",
      "Supported Technologies": "DirectX 11.2 , OpenCL 1.2 , OpenGL 4.3",
    });

    expect(parts).toEqual([
      {
        part: "cpu",
        brand: "AMD",
        name: "AMD RX-421ND RE421NAAY43KA",
        code_name: "RE421NAAY43KA",
        series: "R-Series",
        cpu_spec: { family: "Embedded R-Series", socket: "FP4", total_cores: 4 },
        cpu_performance: { base_frequency: 2.1, turbo_frequency: 3.4, tdp: 35 },
        cpu_core_config: [
          { name: "Excavator", count: 4, base_frequency: 2.1, turbo_frequency: 3.4 },
        ],
        cpu_memory: [
          { type: "DDR3", speed: 2133, channel_count: 2 },
          { type: "DDR4", speed: 2400, channel_count: 2 },
        ],
        processor_cache: { L2_cache: 2 },
        gpu_spec: { family: "Radeon R7", execution_unit: 8 },
        gpu_performance: { boost_frequency: 0.8 },
        gpu_feature: { DirectX: "11.2", OpenCL: "1.2", OpenGL: "4.3" },
      },
    ]);
    expect(issues).toEqual([]);
    expect(unread).toEqual([]);
  });

  it("maps a desktop processor", () => {
    const { parts, issues, unread } = cpu({
      Name: "AMD Ryzen 7 5700X3D 100-000001503",
      Family: "Ryzen",
      Series: "Ryzen 5000 Series",
      "Form Factor": "Desktops , Boxed Processor",
      "# of CPU Cores": 8,
      "# of Threads": 16,
      "Max. Boost Clock": "Up to 4.1 GHz",
      "Base Clock": "3 GHz",
      "L2 Cache": "4 MB",
      "L3 Cache": "96 MB",
      "Default TDP": "105W",
      "L1 Cache": "512 KB",
      "Processor Technology for CPU Cores": "TSMC 7nm FinFET",
      "CPU Socket": "AM4",
      "Launch Date": "01/08/2024",
      "System Memory Type": "DDR4",
      "Memory Channels": 2,
      "Graphics Model": "Discrete Graphics Card Required",
      "Product ID Boxed": "100-100001503WOF , 100-100001503",
      "Product ID Tray": "100-000001503",
      "Supported Technologies": "DirectX 12 Technology",
    });

    expect(parts).toEqual([
      {
        part: "cpu",
        brand: "AMD",
        name: "AMD Ryzen 7 5700X3D 100-000001503",
        code_name: "100-000001503",
        series: "Ryzen 5000 Series",
        launch_date: new Date("2024-01-08"),
        cpu_spec: {
          family: "Ryzen",
          socket: "AM4",
          total_cores: 8,
          total_threads: 16,
          lithography: "TSMC 7 nm",
        },
        cpu_performance: { base_frequency: 3, turbo_frequency: 4.1, tdp: 105 },
        cpu_memory: [{ type: "DDR4", channel_count: 2 }],
        processor_cache: { L1_cache: 0.5, L2_cache: 4, L3_cache: 96 },
      },
    ]);
    expect(issues).toEqual([]);
    expect(unread).toEqual([]);
  });

  it("maps a server processor given with two memory configurations", () => {
    const { parts, issues, unread } = cpu({
      Name: "AMD EPYC 7261 PS7261BEV8RAF",
      Series: "EPYC 7001 Series",
      "Socket Count": "1P / 2P",
      "# of CPU Cores": 8,
      "# of Threads": 16,
      "Max. Boost Clock": "Up to 2.9 GHz",
      "Base Clock": "2.5 GHz",
      "L3 Cache": "64 MB",
      "Default TDP": "155W / 170W",
      "CPU Socket": "SP3",
      "System Memory Type": "DDR4",
      "Memory Channels": 8,
      "System Memory Specification": "2400 MT/s / 2666 MT/s",
      "Per Socket Mem BW": "153.6 GB/s / 170.6 GB/s",
      "Product ID Tray": "PS7261BEV8RAF",
      "Workload Affinity": "HPC",
    });

    expect(parts).toEqual([
      {
        part: "cpu",
        brand: "AMD",
        name: "AMD EPYC 7261 PS7261BEV8RAF",
        code_name: "PS7261BEV8RAF",
        series: "EPYC 7001 Series",
        cpu_spec: { family: "EPYC", socket: "SP3", total_cores: 8, total_threads: 16 },
        cpu_performance: { base_frequency: 2.5, turbo_frequency: 2.9, tdp: 170 },
        cpu_memory: [{ type: "DDR4", speed: 2666, channel_count: 8, bandwidth: 170.6 }],
        processor_cache: { L3_cache: 64 },
      },
    ]);
    expect(issues).toEqual([]);
    expect(unread).toEqual([]);
  });

  describe("memory", () => {
    const memory = (raw: Record<string, unknown>) => {
      const { parts, issues } = cpu({ Name: "AMD CPU", ...raw });
      return { rows: parts[0].cpu_memory, issues: issues.map(({ value }) => value) };
    };

    it("gives each type its own speed", () => {
      const rows = [
        { type: "DDR4", speed: 3200 },
        { type: "LPDDR4", speed: 4266 },
      ];
      expect(memory({ "System Memory Type": "DDR4 - Up to 3200 , LPDDR4 - Up to 4266" })).toEqual({
        rows,
        issues: [],
      });
      expect(
        memory({
          "System Memory Type": "DDR4 , LPDDR4",
          "System Memory Specification": "3200 MT/s / 4266 MT/s",
        })
      ).toEqual({ rows, issues: [] });
    });

    it("saves each type of the cell as a row", () => {
      expect(memory({ "System Memory Type": "DDR5 (FP7r2) , LPDDR5X (FP7-FP8)" })).toEqual({
        rows: [{ type: "DDR5" }, { type: "LPDDR5X" }],
        issues: [],
      });
      expect(memory({ "System Memory Type": "DDR4 , LPDDR4X", "Memory Channels": 2 })).toEqual({
        rows: [
          { type: "DDR4", channel_count: 2 },
          { type: "LPDDR4X", channel_count: 2 },
        ],
        issues: [],
      });
    });

    it("saves DDR3 and DDR3L as one row", () => {
      expect(
        memory({
          "System Memory Type": "DDR3 , DDR3L",
          "System Memory Specification": "Up to 2133 MT/s",
        })
      ).toEqual({ rows: [{ type: "DDR3", speed: 2133 }], issues: [] });
    });

    it("reports a memory without a type and the impossible values", () => {
      expect(
        memory({
          "System Memory Type": "Not Listed",
          "System Memory Specification": "Up to 1600 MT/s",
        })
      ).toEqual({ rows: undefined, issues: ["Up to 1600 MT/s"] });
      expect(
        memory({
          "System Memory Type": "DDR4",
          "System Memory Specification": "Up to 186 MT/s",
          "Memory Channels": 3,
        })
      ).toEqual({ rows: [{ type: "DDR4" }], issues: ["3", "Up to 186 MT/s"] });
    });
  });

  describe("code name", () => {
    const code = (raw: Record<string, unknown>) => {
      const { parts, issues } = cpu({ Name: "AMD Ryzen 5 6600H", ...raw });
      return [parts[0].code_name, ...issues.map(({ value }) => value)];
    };

    it("takes the first ID of a cell and reports those of the other packages", () => {
      expect(
        code({
          "Product ID Tray": "100-000001319 (FP7r2) , 100-000001383 (FP7) , 100-000001309 (FP8)",
        })
      ).toEqual(["100-000001319", "100-000001383, 100-000001309"]);
      expect(code({ "Product ID Tray": "FP7:  100-000000987 FP7r2:\t100-000000991" })).toEqual([
        "100-000000987",
        "100-000000991",
      ]);
      expect(code({ OPN: "100-000000337E\u200b" })).toEqual(["100-000000337E"]);
    });

    it("uses the model name without an ID of its own", () => {
      expect(code({})).toEqual(["Ryzen 5 6600H"]);
      expect(code({ Name: "6th Gen AMD PRO A12-8800B APU" })).toEqual(["PRO A12-8800B"]);
      expect(code({ "Product ID Tray": "FP7:100-000000546 FP7r2:\t100-000000562" })).toEqual([
        "Ryzen 5 6600H",
        "100-000000546, 100-000000562",
      ]);
      expect(code({ "Product ID Tray": "FP7r2: 1100-000001507" })).toEqual([
        "Ryzen 5 6600H",
        "1100-000001507",
      ]);
    });

    it("falls back to the boxed ID", () => {
      expect(
        code({ "Product ID Tray": "HDZ565WFG2DGM", "Product ID Boxed": "HDZ555WFGMBOX" })
      ).toEqual(["HDZ555WFGMBOX"]);
    });
  });

  it("keeps the list of sockets and drops the package type", () => {
    const socket = (text: string) =>
      cpu({ Name: "AMD CPU", "CPU Socket": text }).parts[0].cpu_spec?.socket;

    expect(socket("FP7 , FP7r2 , FP8")).toBe("FP7, FP7r2, FP8");
    expect(socket("FP6 (BGA)")).toBe("FP6");
    expect(socket("SP4r2")).toBe("SP4r2");
    expect(socket("AM3+")).toBe("AM3+");
    expect(socket("FM1 uPGA")).toBe("FM1");
  });

  it("skips the retail processors that are listed again for their extended availability", () => {
    const { parts, unread } = cpu({
      Name: "AMD Ryzen 5 2400G with Radeon RX Vega 11",
      Series: "Ryzen Processors with extended availability",
      OPN: "YD2400C5M4MFBS",
    });
    expect(parts).toEqual([]);
    expect(unread).toEqual([]);
  });

  it("gives one name to what the pages call differently", () => {
    const read = (raw: Record<string, unknown>) => cpu({ Name: "AMD CPU", ...raw }).parts[0];
    const series = (text: string) => read({ Series: text }).series;
    const graphics = (text: string) => read({ "Graphics Model": text }).gpu_spec?.family;
    const lithography = (text: string) =>
      read({ "Processor Technology for CPU Cores": text }).cpu_spec?.lithography;

    expect(series("A10-Series APU for Laptops")).toBe("A-Series");
    expect(series("Business Class - Quad-Core A10-Series APU for Desktops")).toBe("A-Series");
    expect(series("PRO A-Series A10 APU for Desktops")).toBe("A-Series");
    expect(series("A4-Series APU for Desktops")).toBe("A-Series");
    expect(series("PRO A-Series A12 APU for Laptops")).toBe("A-Series");
    expect(series("Ryzen 5000 Series")).toBe("Ryzen 5000 Series");
    expect(series("Ryzen PRO 5000 Series")).toBe("Ryzen 5000 Series");
    expect(series("Ryzen Threadripper 3000 Series")).toBe("Ryzen 3000 Series");
    expect(series("Ryzen Threadripper PRO 7000 WX-Series")).toBe("Ryzen 7000 Series");
    expect(series("EPYC 7003 Series")).toBe("EPYC 7003 Series");
    expect(series("EPYC 9004 Series")).toBe("EPYC 9004 Series");
    expect(series("EPYC Embedded 7003 Series")).toBe("EPYC 7003 Series");
    expect(series("EPYC Embedded 9004 Series")).toBe("EPYC 9004 Series");
    expect(series("Athlon 3000 Series")).toBe("Athlon 3000 Series");
    expect(series("Athlon PRO 3000 Series")).toBe("Athlon 3000 Series");
    expect(series("Athlon X4")).toBe("Athlon");
    expect(series("Athlon II X4")).toBe("Athlon");
    expect(series("FX 8-Core Black Edition")).toBe("FX-Series");
    expect(series("FX 6-Core Black")).toBe("FX-Series");
    expect(series("FX-Series")).toBe("FX-Series");
    expect(series("Opteron 6300 Series")).toBe("Opteron");
    expect(series("Business Class - AMD Phenom X4 Quad-Core")).toBe("Phenom");
    expect(series("Phenom II X4")).toBe("Phenom");
    expect(series("Sempron 100 Series")).toBe("Sempron");
    expect(series("Ryzen Embedded V2000 Series")).toBe("Ryzen Embedded V2000 Series");
    expect(series("Ryzen AI 300 Series")).toBe("Ryzen AI 300 Series");
    expect(series("Ryzen Z1")).toBe("Ryzen Z1 Series");
    expect(series("2nd Generation G-Series SOC")).toBe("2nd Generation G-Series");
    expect(series("R-Series SOC")).toBe("R-Series");

    expect(["R7", "Radeon R7 Series", "AMD Radeon R7 Graphics"].map(graphics)).toEqual(
      Array(3).fill("Radeon R7")
    );
    expect(graphics("AMD Radeon  Graphics")).toBe("Radeon Graphics");
    expect(graphics("Radeon RX Vega 11 Graphics")).toBe("Radeon Vega 11");
    expect(graphics("Discrete Graphics Card Required")).toBeUndefined();

    expect(lithography("12nm")).toBe("12 nm");
    expect(lithography("12nm FinFET")).toBe("12 nm");
    expect(lithography("TSMC 5nm FinFET")).toBe("TSMC 5 nm");
  });

  it("does not trust the values that cannot be right", () => {
    const { parts, issues } = cpu({
      Name: "AMD CPU",
      "# of CPU Cores": 4,
      "Base Clock": "2.6 GHz",
      "Max. Boost Clock": "Up to 2 GHz",
      "L1 Cache": "348 KB",
      "L2 Cache": "8 MB",
      "Graphics Core Count": 12,
    });

    expect(parts[0]).toMatchObject({ cpu_performance: { base_frequency: 2.6 } });
    expect(parts[0].processor_cache).toBeUndefined();
    expect(parts[0].gpu_spec).toBeUndefined();
    expect(issues.map(({ field }) => field).sort()).toEqual([
      "cpu_performance.turbo_frequency",
      "gpu_spec.family",
      "processor_cache.L1_cache",
      "processor_cache.L2_cache",
    ]);
  });

  it("reads the TDP and the launch dates in all their forms", () => {
    const read = (tdp: string, date: string) => {
      const { parts, issues } = cpu({ Name: "AMD CPU", TDP: tdp, "Launch Date": date });
      const launch = parts[0].launch_date as Date | undefined;
      return [
        parts[0].cpu_performance?.tdp,
        launch?.toISOString().slice(0, 10),
        ...issues.map(({ value }) => value),
      ];
    };

    expect(read("15 (10 - 25)W", "07/2020")).toEqual([15, "2020-07-01"]);
    expect(read("12--25W", "3Q 2016")).toEqual([25, "2016-07-01"]);
    expect(read("45+W", "2Q18")).toEqual([45, "2018-04-01"]);
    expect(read("4.5-15W", "Q12021")).toEqual([15, "2021-01-01"]);
    expect(read("65W", "Channel: 7/27/2017, OEM: 9/5/2016")).toEqual([
      65,
      "2017-07-27",
      "OEM: 9/5/2016",
    ]);
  });
});

describe("AMD graphics", () => {
  it("maps a consumer GPU", () => {
    const { parts, issues, unread } = gpu({
      Name: "AMD Radeon RX 6700 XT",
      Family: "Radeon RX",
      Series: "Radeon RX 6000 Series",
      "Board Type": "Component",
      "Launch Date": "3/1/2021",
      "Additional Power Connector": "1x8-Pin + 1x6-Pin",
      "Compute Units": 40,
      "Base Frequency": "2321 MHz",
      "Boost Frequency": "Up to 2581 MHz",
      "Game Frequency": "2424 MHz",
      "Ray Accelerators": 40,
      ROPs: 64,
      "Stream Processors": "2560",
      "Texture Units": "160",
      "Typical Board Power (Desktop)": "230 W",
      "AMD Infinity Cache Technology": "96 MB",
      "Memory Speed": "Up to 16 Gbps",
      "Max Memory Size": "12 GB",
      "Memory Type": "GDDR6",
      "Memory Interface": "192-bit",
      "Memory Bandwidth": "Up to 384 GB/s",
      "Effective Memory Bandwidth": "Up to 1278 GB/s",
      "Supported Technologies": "DirectX 12 Technology , The Vulkan API , OpenGL 4.6",
    });

    expect(parts).toEqual([
      {
        part: "gpu",
        brand: "AMD",
        name: "AMD Radeon RX 6700 XT",
        code_name: "RX-6700-XT",
        series: "Radeon RX 6000 Series",
        launch_date: new Date("2021-03-01"),
        gpu_spec: {
          family: "Radeon RX",
          core_count: 2560,
          execution_unit: 40,
          rops: 64,
          tmus: 160,
          ray_tracing: 40,
        },
        gpu_performance: { base_frequency: 2.321, boost_frequency: 2.581, tdp: 230 },
        gpu_memory: {
          type: "GDDR6",
          speed: 16000,
          capacity: 12,
          bandwidth: 384,
          bus_width: 192,
        },
        gpu_feature: { DirectX: "12", OpenGL: "4.6" },
        processor_cache: { L3_cache: 96 },
      },
    ]);
    expect(issues).toEqual([]);
    expect(unread).toEqual([]);
  });

  it("maps a professional GPU", () => {
    const { parts, issues, unread } = gpu({
      Name: "AMD Radeon PRO V520",
      Family: "Radeon PRO",
      Series: "Radeon PRO V Series",
      "Launch Date": "1/10/2020",
      "Compute Units": 36,
      "Stream Processors": "2304",
      "Memory Interface": "2048-bit",
      "Peak Engine Clock": "1.6 GHz",
      "Total Board Power (TBP)": "225W Peak",
      "Dedicated Memory Size": "8 GB",
      "Dedicated Memory Type": "HBM2",
      "Memory Clock": "1 GHz",
      "Peak Memory Bandwidth": "512 GB/s",
      "Bus Type": "PCIe 4.0 x16 , PCIe 3.0 x16",
      DirectX: "12.0 (feature level 12_1)",
      OpenGL: 4.6,
      OpenCL: 2,
      Vulkan: 1.1,
    });

    expect(parts).toEqual([
      {
        part: "gpu",
        brand: "AMD",
        name: "AMD Radeon PRO V520",
        code_name: "PRO-V520",
        series: "Radeon PRO V Series",
        launch_date: new Date("2020-01-10"),
        gpu_spec: { family: "Radeon PRO", core_count: 2304, execution_unit: 36 },
        gpu_performance: { boost_frequency: 1.6, tdp: 225 },
        gpu_memory: { type: "HBM2", speed: 2000, capacity: 8, bandwidth: 512, bus_width: 2048 },
        gpu_feature: {
          DirectX: "12",
          OpenGL: "4.6",
          OpenCL: "2.0",
          Vulkan: "1.1",
        },
      },
    ]);
    expect(issues).toEqual([]);
    expect(unread).toEqual([]);
  });

  it("keeps the higher of two configurations and reports the others", () => {
    const { parts, issues } = gpu({
      Name: "Radeon 620",
      Family: "Radeon 600|500|400",
      Series: "Radeon 600 Series",
      "Launch Date": "August 2017",
      "Compute Units": "6",
      "Stream Processors": "320 / 384",
      "Texture Units": "20 / 24",
      "Memory Speed": "Up to 4.5 Gbps",
      "Memory Type": "DDR3 / GDDR5",
      "Memory Interface": "64-bit",
      "Memory Bandwidth": "Up to 48 GB/s",
    });

    expect(parts[0]).toMatchObject({
      code_name: "Radeon-620",
      gpu_spec: { family: "Radeon 600", core_count: 384, tmus: 24, execution_unit: 6 },
      gpu_memory: { type: "GDDR5", bus_width: 64, bandwidth: 48 },
    });
    expect(parts[0].gpu_memory?.speed).toBeUndefined();
    expect(issues.map(({ field }) => field)).toEqual([
      "gpu_spec.core_count",
      "gpu_spec.tmus",
      "gpu_memory.type",
      "gpu_memory.speed",
    ]);
  });

  it("reads ranges, totals of two chips and wrong core counts", () => {
    const [oem] = gpu({
      Name: "Radeon RX 580 (OEM)",
      "Base Frequency": "1120 MHz - 1257 MHz",
      "Boost Frequency": "Up to 1266 MHz - Up to 1340 MHz",
      "GPU Power": "85-110 W",
    }).parts;
    expect(oem).toMatchObject({
      code_name: "RX-580-OEM",
      gpu_performance: { base_frequency: 1.257, boost_frequency: 1.34, tdp: 110 },
    });

    const duo = gpu({
      Name: "Radeon Pro Duo",
      "Compute Units": 72,
      "Stream Processors": "4608 (2x2304)",
    });
    expect(duo.parts[0].gpu_spec).toEqual({ core_count: 4608, execution_unit: 72 });

    const wrong = gpu({
      Name: "AMD Radeon PRO W7600",
      "Compute Units": 32,
      "Stream Processors": "2440",
    });
    expect(wrong.parts[0].gpu_spec).toEqual({ execution_unit: 32 });
    expect(wrong.issues).toHaveLength(1);
  });

  it("skips what is not a GPU", () => {
    expect(gpu({ Name: "FirePro S400 Synchronization Module", Cooling: "Passive" })).toMatchObject({
      parts: [],
      skipped: true,
      unread: [],
    });
  });

  // From `raw/amd/Accelerator Specifications.csv`, which the JSON lacks
  it("maps an accelerator", () => {
    const { parts, issues } = gpu({
      Name: "AMD Instinct™ MI300X",
      Family: "Instinct",
      Series: "Instinct MI300 Series",
      "Stream Processors": "19,456",
      "Matrix Cores": "1216",
      "Compute Units": "304",
      "Peak Engine Clock": "2100 MHz",
      "Typical Board Power (TBP)": "750W Peak",
      "Last Level Cache (LLC)": "256 MB",
      "Dedicated Memory Size": "192 GB",
      "Dedicated Memory Type": "HBM3",
      "Memory Interface": "8192-bit",
      "Memory Clock": "5.2 GHz",
      "Peak Memory Bandwidth": "5.3 TB/s",
    });

    expect(parts[0]).toMatchObject({
      gpu_spec: { core_count: 19456, execution_unit: 304, tensor: 1216 },
      gpu_performance: { boost_frequency: 2.1, tdp: 750 },
      gpu_memory: { type: "HBM3", speed: 5200, capacity: 192, bandwidth: 5300, bus_width: 8192 },
      processor_cache: { L3_cache: 256 },
    });
    expect(issues).toEqual([]);
  });
});
