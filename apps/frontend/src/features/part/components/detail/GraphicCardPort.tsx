import * as GraphicCardPort from "@pc-builder/shared/part/info/GraphicCardPort";

import { Label } from "@/i18n/Label";

import { Table } from "../utils/Table";

const GraphicCardPortTable = ({ defaultValue }: { defaultValue: GraphicCardPort.DTO[] }) => (
  <Table.Component>
    <Table.Head>
      <Table.Row>
        <Table.Cell>
          <Label of={GraphicCardPort.Label.type} />
        </Table.Cell>
        <Table.Cell>
          <Label of={GraphicCardPort.Label.name} />
        </Table.Cell>
        <Table.Cell>
          <Label of={GraphicCardPort.Label.count} />
        </Table.Cell>
      </Table.Row>
    </Table.Head>
    <tbody>
      {defaultValue.map((val) => (
        <Table.Row key={`port-${val.name}`}>
          <Table.Cell>
            <Label of={val.type} />
          </Table.Cell>
          <Table.Cell>{val.name}</Table.Cell>
          <Table.Cell>{val.count}</Table.Cell>
        </Table.Row>
      ))}
    </tbody>
  </Table.Component>
);

export default GraphicCardPortTable;
