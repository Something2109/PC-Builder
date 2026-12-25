import { Infos, Products } from "@pc-builder/shared/part";

import { MapperSource } from "../core/types";
import {
  dataRates,
  gigabytes,
  gigahertz,
  graphicMemoryType,
  launchDate,
  number,
  numbers,
} from "../core/values";
import { apiVersion, plainName } from "./text";

const GPU: MapperSource = {
  file: "parts/arkintel/gpu.json",
  product: Products.GPU,

  map(record, context) {
    const name = plainName(record.text("Name"));
    const model = record.text("Model Number");
    if (!name || !model) return null;

    // The A770 is sold with 8 or 16 GB, which only the name tells
    const variant = name.match(/\(\d+GB\)$/)?.[0];

    // The mobile chips have a range such as `35W - 50W`: the highest is kept
    const power = numbers(record.text("TBP", "TGP"));

    const capacities = gigabytes(record.text("Memory Size"));
    const range = record.text("Memory");
    if (range) context.issue("gpu_memory.capacity", "range of capacities", range);

    record.ignore(
      /^(?:Lithography Type|Vertical Segment|Marketing Status|Expected Discontinuance)/,
      /^(?:Warranty Period|Embedded Options Available|Device ID|PCI Express Configurations)/,
      /^(?:Render Slices|GPU Peak TOPS|Graphics Clock - LP|TBP - LP|Multi-Format Codec)/,
      /^(?:# of Displays|Graphics Output|Max Resolution|H\.26|AV1|VP9|VESA|Intel Deep Link)/,
      /^(?:Ray Tracing|oneAPI Support|OpenVINO Support)$/
    );

    return {
      name,
      code_name: variant ? `${model} ${variant}` : model,
      launch_date: launchDate(record.text("Launch Date")),
      [Infos.GPU_SPEC]: {
        family: record.text("Microarchitecture"),
        core_count: number(record.text("Xe-cores")),
        execution_unit: number(record.text("Execution Units", "Xe Vector Engines")),
        ray_tracing: number(record.text("Ray Tracing Units")),
        tensor: number(record.text("Intel Xe Matrix Extensions (Intel XMX) Engines")),
      },
      [Infos.GPU_PERF]: {
        boost_frequency: gigahertz(record.text("Graphics Clock"))[0],
        tdp: power.length > 0 ? Math.max(...power) : undefined,
      },
      [Infos.GPU_MEMORY]: {
        type: graphicMemoryType(record.text("Memory Type")),
        speed: dataRates(record.text("Graphics Memory Speed"))[0],
        capacity: capacities[0],
        bandwidth: number(record.text("Graphics Memory Bandwidth")),
        bus_width: number(record.text("Graphics Memory Interface")),
      },
      [Infos.GPU_FEAT]: {
        DirectX: apiVersion(record.text("DirectX* Support")),
        OpenGL: apiVersion(record.text("OpenGL* Support")),
        OpenCL: apiVersion(record.text("OpenCL* Support")),
        Vulkan: apiVersion(record.text("Vulkan* Support")),
      },
    };
  },
};

export default GPU;
