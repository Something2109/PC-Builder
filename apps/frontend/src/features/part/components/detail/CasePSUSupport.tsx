import * as CasePSUSupport from "@pc-builder/shared/part/info/CasePSUSupport";

import { Label } from "@/i18n/Label";

import { Table } from "../utils/Table";

const CasePSUSupportTable = ({ defaultValue }: { defaultValue: CasePSUSupport.DTO[] }) => (
  <Table.Component>
    <Table.Head>
      <Table.Row>
        <Table.Cell>
          <Label of={CasePSUSupport.Label.psu_support} />
        </Table.Cell>
      </Table.Row>
    </Table.Head>
    <tbody>
      <Table.Row>
        <Table.Cell>{defaultValue.map((val) => val.psu_support).join(", ")}</Table.Cell>
      </Table.Row>
    </tbody>
  </Table.Component>
);

export default CasePSUSupportTable;
