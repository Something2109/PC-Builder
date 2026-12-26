import { ExternalPorts } from "@pc-builder/shared/interface";
import * as PartExternalPorts from "@pc-builder/shared/part/info/PartExternalPorts";

import { Label } from "@/i18n/Label";

import { Table } from "../utils/Table";

const PartExternalPortTable = ({
  defaultValue,
}: Readonly<{
  defaultValue: PartExternalPorts.DTO[];
}>) => {
  const groupByType = Object.groupBy(defaultValue, (val) => val.type);

  return (
    <Table.Component>
      <Table.Head>
        <Table.Row>
          <Table.Cell>
            <Label of={PartExternalPorts.Label.type} />
          </Table.Cell>
          <Table.Cell>
            <Label of={PartExternalPorts.Label.name} />
          </Table.Cell>
          <Table.Cell>
            <Label of={PartExternalPorts.Label.count} />
          </Table.Cell>
        </Table.Row>
      </Table.Head>
      <tbody>
        {ExternalPorts.Type.options.map((type) =>
          groupByType[type]?.map((value, index, arr) => (
            <Table.Row key={`External-${type}-${value.name}`}>
              {index === 0 && (
                <Table.Cell className="font-bold" rowSpan={arr.length}>
                  <Label of={type} />
                </Table.Cell>
              )}
              <Table.Cell>{value.name}</Table.Cell>
              <Table.Cell>{value.count}</Table.Cell>
            </Table.Row>
          ))
        )}
      </tbody>
    </Table.Component>
  );
};

export default PartExternalPortTable;
