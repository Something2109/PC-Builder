import * as CPUBlockSocketSupport from "@pc-builder/shared/part/info/CPUBlockSocketSupport";

import { Label } from "@/i18n/Label";

import { Table } from "../utils/Table";

const CPUBlockSocketSupportTable = ({
  defaultValue,
}: {
  defaultValue: CPUBlockSocketSupport.DTO[];
}) => (
  <Table.Component>
    <Table.Head>
      <Table.Row>
        <Table.Cell>
          <Label of={CPUBlockSocketSupport.Label.socket} />
        </Table.Cell>
      </Table.Row>
    </Table.Head>
    <tbody>
      <Table.Row>
        <Table.Cell>{defaultValue.map((val) => val.socket).join(", ")}</Table.Cell>
      </Table.Row>
    </tbody>
  </Table.Component>
);

export default CPUBlockSocketSupportTable;
