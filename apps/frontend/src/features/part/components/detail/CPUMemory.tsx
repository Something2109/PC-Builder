import * as CPUMemory from "@pc-builder/shared/part/info/CPUMemory";
import { MemorySpeedUnit, MemoryUnits, TransferSpeedUnit } from "@pc-builder/shared/Units";

import { useT } from "@/i18n/client";
import { Label } from "@/i18n/Label";
import { SuffixDisplay, UnitDisplay } from "@/ui/Display";

import { Table } from "../utils/Table";

export default function CPUMemoryTable({ defaultValue }: { defaultValue: CPUMemory.DTO[] }) {
  const t = useT("part");

  return (
    <Table.Component>
      <Table.Head>
        <Table.Row>
          <Table.Cell>
            <Label of={CPUMemory.Label.type} />
          </Table.Cell>
          <Table.Cell>
            <Label of={CPUMemory.Label.speed} />
          </Table.Cell>
          <Table.Cell>
            <Label of={CPUMemory.Label.capacity} />
          </Table.Cell>
          <Table.Cell>
            <Label of={CPUMemory.Label.channel_count} />
          </Table.Cell>
          <Table.Cell>
            <Label of={CPUMemory.Label.bandwidth} />
          </Table.Cell>
        </Table.Row>
      </Table.Head>
      <tbody>
        {defaultValue.map((val) => (
          <Table.Row key={`memory-${val.type}-${val.speed}`}>
            <Table.Cell>{val.type}</Table.Cell>
            <Table.Cell>
              <UnitDisplay Unit={TransferSpeedUnit} defaultUnit="MT/s" defaultValue={val.speed} />
            </Table.Cell>
            <Table.Cell>
              <UnitDisplay Unit={MemoryUnits} defaultUnit="GB" defaultValue={val.capacity} />
            </Table.Cell>
            <Table.Cell>
              <SuffixDisplay suffix={t("channels")}>{val.channel_count}</SuffixDisplay>
            </Table.Cell>
            <Table.Cell>
              <UnitDisplay Unit={MemorySpeedUnit} defaultUnit="GB/s" defaultValue={val.bandwidth} />
            </Table.Cell>
          </Table.Row>
        ))}
      </tbody>
    </Table.Component>
  );
}
