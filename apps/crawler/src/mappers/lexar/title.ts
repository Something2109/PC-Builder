const WORDS: Record<string, string> = {
  nvme: "NVMe",
  professional: "Professional",
  with: "with",
  heatsink: "Heatsink",
  desktop: "Desktop",
  laptop: "Laptop",
  memory: "Memory",
  nm800pro: "NM800 PRO",
};

/**
 * The records have no name, but the slug of the page is the title of the product:
 * `lexar-nm710-m-2-2280-pcie-gen4x4-nvme-ssd` is `NM710 M.2 2280 PCIe Gen4x4 NVMe SSD`.
 */
export function readTitle(url?: string): string | undefined {
  return url
    ?.match(/\/product\/([^/]+)\/?$/)?.[1]
    .replace(/^lexar-/, "")
    .replace(/-\d$/, "") // Added by the website to a slug already in use
    .split("-")
    .map((word) => WORDS[word] ?? word.toUpperCase())
    .join(" ")
    .replace("M 2 ", "M.2 ")
    .replace(/PCIE (\d) (\d)/, "PCIe $1.$2")
    .replace("PCIE", "PCIe")
    .replace(/GEN ?(\d)X(\d)/, "Gen$1x$2")
    .replace("6GB S", "6Gb/s");
}
