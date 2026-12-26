import type { IssueCategory, IssueCode } from "@pc-builder/shared/build/issue";

/** Every code is needed here: a new one without a translation is a type error. */
const issue: Readonly<Record<IssueCode | IssueCategory, string>> = {
  MISSING_PART: "Thiếu linh kiện",
  CONFLICT: "Linh kiện xung đột",
  INCOMPATIBLE: "Linh kiện không tương thích",
  SIZE_NOT_FIT: "Không vừa kích thước",
  CAPACITY_EXCEEDED: "Không đủ khe cắm",
  INSUFFICIENT_POWER: "Nguồn không đủ công suất",
  MISSING_SPEC: "Linh kiện thiếu thông số",

  PART_REQUIRED: "Cần có {product}.",
  STORAGE_REQUIRED: "Cần ít nhất một ổ cứng (SSD hoặc HDD).",
  GRAPHIC_CARD_REQUIRED: "Cần có card đồ họa vì CPU không có đồ họa tích hợp.",
  COOLER_REQUIRED: "Cần có tản nhiệt cho CPU (tản nhiệt khí, AIO hoặc block CPU).",
  CUSTOM_LOOP_PART_REQUIRED: "Tản nhiệt nước custom cần có {product}.",

  COOLER_MULTIPLE: "Chỉ chọn một loại tản nhiệt CPU (tản nhiệt khí, AIO hoặc block CPU).",

  CPU_SOCKET_MISMATCH:
    "CPU dùng socket {cpuSocket}, không khớp với socket {mainboardSocket} của mainboard.",
  COOLER_SOCKET_UNSUPPORTED: "{product} không hỗ trợ socket {mainboardSocket} của mainboard.",
  RAM_INTERFACE_MISMATCH:
    "RAM chuẩn {ramInterface} không lắp được vào mainboard dùng {mainboardInterface}.",
  RAM_FORM_FACTOR_MISMATCH:
    "RAM loại {ramFormFactor} không lắp được vào khe {mainboardFormFactor} của mainboard.",
  PCIE_X16_SLOT_MISSING: "Mainboard không có khe PCIe x16 cho card đồ họa.",

  CASE_MAINBOARD_FORM_FACTOR_UNSUPPORTED: "Vỏ case không lắp được mainboard cỡ {formFactor}.",
  CASE_PSU_FORM_FACTOR_UNSUPPORTED: "Vỏ case không lắp được nguồn chuẩn {formFactor}.",
  PSU_TOO_LONG: "Nguồn dài {length}mm, vỏ case chỉ lắp được nguồn dài tối đa {maxLength}mm.",
  COOLER_TOO_TALL:
    "Tản nhiệt cao {height}mm, vỏ case chỉ lắp được tản nhiệt cao tối đa {maxHeight}mm.",
  GRAPHIC_CARD_TOO_LONG:
    "Card đồ họa dài {length}mm, vỏ case chỉ lắp được card dài tối đa {maxLength}mm.",
  CASE_RADIATOR_UNSUPPORTED: "Vỏ case không có chỗ lắp radiator {formFactor}mm của tản nhiệt AIO.",

  RAM_SLOT_EXCEEDED: "Cấu hình có {sticks} thanh RAM, mainboard chỉ có {slots} khe RAM.",
  M2_SLOT_EXCEEDED: "Cấu hình có {drives} SSD M.2 PCIe, mainboard chỉ có {slots} khe M.2 PCIe.",

  PSU_WATTAGE_TOO_LOW:
    "Card đồ họa cần nguồn ít nhất {minimum}W, nguồn đang chọn chỉ có {wattage}W.",
  PSU_POWER_EXCEEDED:
    "CPU và card đồ họa cần ít nhất {power}W, vượt quá công suất {wattage}W của nguồn.",

  SPEC_MISSING: "{product} chưa có thông tin {attribute}.",
};

export default issue;
