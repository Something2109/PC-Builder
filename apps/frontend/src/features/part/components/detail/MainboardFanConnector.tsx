import * as MainboardFanConnector from "@pc-builder/shared/part/info/MainboardFanConnector";

import { Label } from "@/i18n/Label";

import { Table } from "../utils/Table";

const MainboardFanConnectorTable = ({
  defaultValue,
}: {
  defaultValue: MainboardFanConnector.DTO[];
}) => (
  <Table.Component>
    <Table.Head>
      <Table.Row>
        <Table.Cell>
          <Label of={MainboardFanConnector.Label.type} />
        </Table.Cell>
        <Table.Cell>
          <Label of={MainboardFanConnector.Label.connector} />
        </Table.Cell>
        <Table.Cell>
          <Label of={MainboardFanConnector.Label.count} />
        </Table.Cell>
      </Table.Row>
    </Table.Head>
    <tbody>
      {defaultValue.map((val) => (
        <Table.Row key={`port-${val.type}-${val.connector}`}>
          <Table.Cell>{val.type}</Table.Cell>
          <Table.Cell>{val.connector}</Table.Cell>
          <Table.Cell>{val.count}</Table.Cell>
        </Table.Row>
      ))}
    </tbody>
  </Table.Component>
);

export default MainboardFanConnectorTable;
