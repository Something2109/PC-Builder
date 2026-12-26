import * as PSUConnector from "@pc-builder/shared/part/info/PSUConnector";

import { Label } from "@/i18n/Label";

import { Table } from "../utils/Table";

const PSUConnectorTable = ({ defaultValue }: { defaultValue: PSUConnector.DTO[] }) => (
  <Table.Component>
    <Table.Head>
      <Table.Row>
        <Table.Cell>
          <Label of={PSUConnector.Label.type} />
        </Table.Cell>
        <Table.Cell>
          <Label of={PSUConnector.Label.count} />
        </Table.Cell>
      </Table.Row>
    </Table.Head>
    <tbody>
      {defaultValue.map((val) => (
        <Table.Row key={`port-${val.type}`}>
          <Table.Cell>{val.type}</Table.Cell>
          <Table.Cell>{val.count}</Table.Cell>
        </Table.Row>
      ))}
    </tbody>
  </Table.Component>
);

export default PSUConnectorTable;
