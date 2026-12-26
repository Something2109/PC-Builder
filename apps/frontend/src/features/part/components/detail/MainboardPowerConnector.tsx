import * as MainboardPowerConnector from "@pc-builder/shared/part/info/MainboardPowerConnector";

import { Label } from "@/i18n/Label";

import { Table } from "../utils/Table";

const MainboardPowerConnectorTable = ({
  defaultValue,
}: {
  defaultValue: MainboardPowerConnector.DTO[];
}) => (
  <Table.Component>
    <Table.Head>
      <Table.Row>
        <Table.Cell>
          <Label of={MainboardPowerConnector.Label.type} />
        </Table.Cell>
        <Table.Cell>
          <Label of={MainboardPowerConnector.Label.count} />
        </Table.Cell>
      </Table.Row>
    </Table.Head>
    <tbody>
      {defaultValue.map((val) => (
        <Table.Row key={`power-${val.type}`}>
          <Table.Cell>{val.type}</Table.Cell>
          <Table.Cell>{val.count}</Table.Cell>
        </Table.Row>
      ))}
    </tbody>
  </Table.Component>
);

export default MainboardPowerConnectorTable;
