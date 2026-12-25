import { Infos, Products } from "@pc-builder/shared/part";

import { MapperSource, PartDraft } from "../core/types";
import { gigabytes, gigahertz, graphicMemoryType, number, numbers } from "../core/values";

type Table = Record<string, Record<string, unknown>>;

const isSeries = (column: string) => / Series$/.test(column);

/** `RTX 4070 Ti` is of the `RTX 40 Series`, `GTX 1650` of the `GTX 16 Series`. */
function belongsTo(model: string, series: string) {
  const [, line, digits] = series.match(/^(\w+) (\d+?)0* Series$/) ?? [];
  const prefix = digits?.length === 1 ? `${digits}0` : digits;
  return prefix !== undefined && new RegExp(`\\b${line} ${prefix}\\d\\d\\b`).test(model);
}

/**
 * The file is a list of comparison tables, `{ [column]: { [row]: value } }`: one compares the
 * series, the others the models of a series. A record is one model, with its series and the CUDA
 * capability of the series, which the GTX 16 table does not repeat.
 */
function records(content: unknown): Record<string, unknown>[] {
  const columns = (content as Table[]).flatMap((table) => Object.entries(table));
  const series = columns.filter(([name]) => isSeries(name.trim()));

  return columns.flatMap(([column, values]) => {
    const name = column.trim();
    if (isSeries(name)) return [];
    const [title, shared] = series.find(([key]) => belongsTo(name, key.trim())) ?? [];
    return [
      {
        Name: name,
        Series: title?.trim(),
        "Series CUDA Capability": shared?.["CUDA Capability"],
        ...values,
      },
    ];
  });
}

/** Software features, the video engines, and the size, ports and power of the reference card. */
const IGNORED: (string | RegExp)[] = [
  /^(?:Shader Cores|Ray Tracing(?: Cores)?|Tensor Cores.*)$/,
  /^NVIDIA(?:®)? (?:DLSS|Reflex|Broadcast|GeForce|Ansel|FreeStyle|ShadowPlay|Highlights)/,
  /^NVIDIA (?:G-SYNC|Studio|Omniverse|GPU Boost|NVLink|Encoder|Decoder)/,
  /^(?:Game Ready|PCI Express|Resizable BAR|AV1|VR Ready)/,
  /^(?:Maximum Digital|Standard Display|Multi Monitor|HDCP)/,
  /^(?:Length|Width|Slot)$/,
  /^(?:Maximum GPU Temperature|Idle Power|Video Playback|Average Gaming)/,
  /^(?:Required|Minimum|Supplementary) (?:System )?Power/,
];

const GPU: MapperSource = {
  file: "parts/nvidia/gpu.json",
  product: Products.GPU,
  records,

  map(record, context) {
    const name = record.text("Name");
    if (!name) return null;

    const clock = (kind: string) =>
      number(record.text(`${kind} Clock (GHz)`)) ??
      gigahertz(`${record.text(`${kind} Clock (MHz)`)} MHz`)[0];
    const supports = (key: string) => record.text(key) === "Yes";
    const directX12Ultimate = supports("Microsoft DirectX® 12 Ultimate");
    const directX12 = supports("Microsoft DirectX® 12 API");
    const cuda = record.text("CUDA Capability", "Series CUDA Capability");

    const memories = (record.text("Standard Memory Config") ?? "").split(/ or /i);
    const powers = numbers(record.text("Total Graphics Power (W)", "Graphics Card Power (W)"));
    if (powers.length > 1 && powers.length !== memories.length) {
      context.issue("gpu_performance.tdp", "several powers for one model", powers.join(", "));
    }

    const draft: PartDraft = {
      series: record.text("Series"),
      [Infos.GPU_SPEC]: {
        family: record.text("NVIDIA Architecture", "NVIDIA Architecture Name"),
        core_count: number(record.text("NVIDIA CUDA® Cores")),
      },
      [Infos.GPU_FEAT]: {
        DirectX: directX12Ultimate ? "12 Ultimate" : directX12 ? "12" : undefined,
        // Vulkan is named without a version
        OpenGL: supports("Vulkan RT API, OpenGL 4.6") ? "4.6" : undefined,
        CUDA: cuda,
      },
    };
    const performance = { base_frequency: clock("Base"), boost_frequency: clock("Boost") };
    const bus_width = number(record.text("Memory Interface Width"));
    record.ignore(...IGNORED);

    // The RTX 4060 Ti is `16 GB GDDR6 or 8 GB GDDR6` with `165 or 160` W: one part for each
    return memories.map((memory, index) => {
      const capacity = gigabytes(memory)[0];
      const fullName = memories.length > 1 ? `${name} (${capacity}GB)` : name;
      const tdp = powers.length === memories.length ? powers[index] : undefined;
      return {
        ...draft,
        name: fullName,
        code_name: fullName,
        [Infos.GPU_PERF]: { ...performance, tdp },
        [Infos.GPU_MEMORY]: { type: graphicMemoryType(memory), capacity, bus_width },
      };
    });
  },
};

export default GPU;
