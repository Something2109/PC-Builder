import * as CaseMainboardSupport from "@pc-builder/shared/part/info/CaseMainboardSupport";

import { Label } from "@/i18n/Label";

import { Table } from "../utils/Table";

const CaseMainboardSupportTable = ({
  defaultValue,
}: {
  defaultValue: CaseMainboardSupport.DTO[];
}) => (
  <Table.Component>
    <Table.Head>
      <Table.Row>
        <Table.Cell>
          <Label of={CaseMainboardSupport.Label.form_factor} />
        </Table.Cell>
      </Table.Row>
    </Table.Head>
    <tbody>
      <Table.Row>
        <Table.Cell>{defaultValue.map((val) => val.form_factor).join(", ")}</Table.Cell>
      </Table.Row>
    </tbody>
  </Table.Component>
);

export default CaseMainboardSupportTable;
