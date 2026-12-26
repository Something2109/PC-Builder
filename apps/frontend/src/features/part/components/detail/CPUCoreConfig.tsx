import * as CPUCoreConfig from "@pc-builder/shared/part/info/CPUCoreConfig";
import { FrequencyUnits } from "@pc-builder/shared/Units";

import { useT } from "@/i18n/client";
import { Label } from "@/i18n/Label";
import { SuffixDisplay, UnitDisplay } from "@/ui/Display";

import { Table } from "../utils/Table";

export default function CPUCoreConfigTable({
  defaultValue,
}: {
  defaultValue: CPUCoreConfig.DTO[];
}) {
  const t = useT("part");

  return (
    <Table.Component>
      <Table.Head>
        <Table.Row>
          <Table.Cell>
            <Label of={CPUCoreConfig.Label.name} />
          </Table.Cell>
          <Table.Cell>
            <Label of={CPUCoreConfig.Label.count} />
          </Table.Cell>
          <Table.Cell>
            <Label of={CPUCoreConfig.Label.base_frequency} />
          </Table.Cell>
          <Table.Cell>
            <Label of={CPUCoreConfig.Label.turbo_frequency} />
          </Table.Cell>
        </Table.Row>
      </Table.Head>
      <tbody>
        {defaultValue.map((val) => (
          <Table.Row key={`core-${val.name}`}>
            <Table.Cell>{val.name}</Table.Cell>
            <Table.Cell>
              <SuffixDisplay suffix={t("cores")}>{val.count}</SuffixDisplay>
            </Table.Cell>
            <Table.Cell>
              <UnitDisplay
                Unit={FrequencyUnits}
                defaultUnit="GHz"
                defaultValue={val.base_frequency}
              />
            </Table.Cell>
            <Table.Cell>
              <UnitDisplay
                Unit={FrequencyUnits}
                defaultUnit="GHz"
                defaultValue={val.turbo_frequency}
              />
            </Table.Cell>
          </Table.Row>
        ))}
      </tbody>
    </Table.Component>
  );
}
