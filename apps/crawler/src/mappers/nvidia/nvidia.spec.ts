import { mapRecord } from "../core/run";
import GPU from "./gpu";

const gpu = (raw: Record<string, unknown>) => mapRecord("NVIDIA", GPU, raw);

describe("NVIDIA graphics cards", () => {
  it("maps a card", () => {
    const { parts, issues } = gpu({
      Name: "GeForce RTX 4090",
      Series: "RTX 40 Series",
      "Series CUDA Capability": "8.9",
      "NVIDIA CUDA® Cores": "16384",
      "Shader Cores": "Ada Lovelace83 TFLOPS",
      "Ray Tracing Cores": "3rd Generation191 TFLOPS",
      "Tensor Cores (AI)": "4th Generation1321 AI TOPS",
      "Boost Clock (GHz)": "2.52",
      "Base Clock (GHz)": "2.23",
      "Standard Memory Config": "24 GB GDDR6X",
      "Memory Interface Width": "384-bit",
      "NVIDIA Architecture": "Ada Lovelace",
      "Microsoft DirectX® 12 Ultimate": "Yes",
      "Vulkan RT API, OpenGL 4.6": "Yes",
      "CUDA Capability": "8.9",
      "Total Graphics Power (W)": "450",
    });

    expect(parts).toEqual([
      {
        part: "gpu",
        name: "NVIDIA GeForce RTX 4090",
        code_name: "GeForce RTX 4090",
        brand: "NVIDIA",
        series: "RTX 40 Series",
        gpu_spec: {
          family: "Ada Lovelace",
          core_count: 16384,
        },
        gpu_performance: {
          base_frequency: 2.23,
          boost_frequency: 2.52,
          tdp: 450,
        },
        gpu_memory: {
          type: "GDDR6X",
          capacity: 24,
          bus_width: 384,
        },
        gpu_feature: {
          DirectX: "12 Ultimate",
          OpenGL: "4.6",
          CUDA: "8.9",
        },
      },
    ]);
    expect(issues).toEqual([]);
  });

  it("maps a card with two memory configurations to two parts", () => {
    const { parts, issues } = gpu({
      Name: "GeForce RTX 4060 Ti",
      Series: "RTX 40 Series",
      "Series CUDA Capability": "8.9",
      "NVIDIA CUDA® Cores": "4352",
      "Shader Cores": "Ada Lovelace22 TFLOPS",
      "Ray Tracing Cores": "3rd Generation51 TFLOPS",
      "Tensor Cores (AI)": "4th Generation353 AI TOPS",
      "Boost Clock (GHz)": "2.54",
      "Base Clock (GHz)": "2.31",
      "Standard Memory Config": "16 GB GDDR6 or 8 GB GDDR6",
      "Memory Interface Width": "128-bit",
      "NVIDIA Architecture": "Ada Lovelace",
      "Microsoft DirectX® 12 Ultimate": "Yes",
      "Vulkan RT API, OpenGL 4.6": "Yes",
      "CUDA Capability": "8.9",
      "Total Graphics Power (W)": "165 or 160",
    });

    expect(parts).toEqual([
      {
        part: "gpu",
        name: "NVIDIA GeForce RTX 4060 Ti (16GB)",
        code_name: "GeForce RTX 4060 Ti (16GB)",
        brand: "NVIDIA",
        series: "RTX 40 Series",
        gpu_spec: {
          family: "Ada Lovelace",
          core_count: 4352,
        },
        gpu_performance: {
          base_frequency: 2.31,
          boost_frequency: 2.54,
          tdp: 165,
        },
        gpu_memory: {
          type: "GDDR6",
          capacity: 16,
          bus_width: 128,
        },
        gpu_feature: {
          DirectX: "12 Ultimate",
          OpenGL: "4.6",
          CUDA: "8.9",
        },
      },
      {
        part: "gpu",
        name: "NVIDIA GeForce RTX 4060 Ti (8GB)",
        code_name: "GeForce RTX 4060 Ti (8GB)",
        brand: "NVIDIA",
        series: "RTX 40 Series",
        gpu_spec: {
          family: "Ada Lovelace",
          core_count: 4352,
        },
        gpu_performance: {
          base_frequency: 2.31,
          boost_frequency: 2.54,
          tdp: 160,
        },
        gpu_memory: {
          type: "GDDR6",
          capacity: 8,
          bus_width: 128,
        },
        gpu_feature: {
          DirectX: "12 Ultimate",
          OpenGL: "4.6",
          CUDA: "8.9",
        },
      },
    ]);
    expect(issues).toEqual([]);
  });

  it("maps the GTX 16 table, with clocks in MHz and the CUDA capability of the series", () => {
    const { parts, issues } = gpu({
      Name: "GeForce GTX 1660 Super",
      Series: "GTX 16 Series",
      "Series CUDA Capability": "7.5",
      "NVIDIA CUDA® Cores": "1408",
      "Boost Clock (MHz)": "1785",
      "Base Clock (MHz)": "1530",
      "Standard Memory Config": "6GB GDDR6",
      "Memory Interface Width": "192-bit",
      "Ray Tracing Cores": "-",
      "Tensor Cores": "-",
      "NVIDIA Architecture Name": "Turing",
      "Microsoft DirectX® 12 API": "Yes",
      "Vulkan RT API, OpenGL 4.6": "Yes",
      "Graphics Card Power (W)": "125",
    });

    expect(parts).toEqual([
      {
        part: "gpu",
        name: "NVIDIA GeForce GTX 1660 Super",
        code_name: "GeForce GTX 1660 Super",
        brand: "NVIDIA",
        series: "GTX 16 Series",
        gpu_spec: {
          family: "Turing",
          core_count: 1408,
        },
        gpu_performance: {
          base_frequency: 1.53,
          boost_frequency: 1.785,
          tdp: 125,
        },
        gpu_memory: {
          type: "GDDR6",
          capacity: 6,
          bus_width: 192,
        },
        gpu_feature: {
          DirectX: "12",
          OpenGL: "4.6",
          CUDA: "7.5",
        },
      },
    ]);
    expect(issues).toEqual([]);
  });
});

describe("the comparison tables", () => {
  it("gives a record for each model, with the values of its series", () => {
    const records = GPU.records?.([
      {
        "RTX 40 Series": { "CUDA Capability": "8.9" },
        "GTX 16 Series": { "CUDA Capability": "7.5" },
      },
      { "GeForce RTX 4090": { "Boost Clock (GHz)": "2.52" } },
      { "GeForce GTX 1650": { "Boost Clock (MHz)": "1665" } },
    ]);

    expect(records).toEqual([
      {
        Name: "GeForce RTX 4090",
        Series: "RTX 40 Series",
        "Series CUDA Capability": "8.9",
        "Boost Clock (GHz)": "2.52",
      },
      {
        Name: "GeForce GTX 1650",
        Series: "GTX 16 Series",
        "Series CUDA Capability": "7.5",
        "Boost Clock (MHz)": "1665",
      },
    ]);
  });
});
