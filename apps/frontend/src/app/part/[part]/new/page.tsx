import type { Metadata } from "next";

import { Products } from "@pc-builder/shared/part";
import { Label as ProductLabel } from "@pc-builder/shared/part/product";
import { Roles } from "@pc-builder/shared/user";

import { AuthRole } from "@/features/auth";
import PartForm from "@/features/part/components/input/Part";
import { PageHeader } from "@/layout/Page";
import { Surface } from "@/ui/Surface";

export const metadata: Metadata = { title: "Add a part" };

const roles = [Roles.ADMIN];

export default async function PartDetailNewPage({
  params,
}: {
  params: Promise<{ part: Products }>;
}) {
  const { part } = await params;

  const SaveLink = `/api/part/${part}`;

  return (
    <AuthRole roles={roles}>
      <div className="max-w-4xl mx-auto space-y-6">
        <PageHeader
          title={`Add a ${ProductLabel[part]}`}
          description="Its specifications can be filled in after it is saved."
          back={{ href: `/part/${part}`, label: `${ProductLabel[part]} Directory` }}
        />
        <Surface>
          <PartForm path={SaveLink} part={part} />
        </Surface>
      </div>
    </AuthRole>
  );
}
