import Part, { Product } from "@pc-builder/shared/part";

import { Label } from "@/i18n/Label";
import { getT } from "@/i18n/server";
import { Badge } from "@/ui/Badge";
import { SurfaceLink } from "@/ui/Surface";

import PartPicture from "./PartPicture";

export default async function PartPanel({ item }: { item: Part.Summary }) {
  const t = await getT("catalog");

  return (
    <SurfaceLink href={`/part/${item.part}/${item.slug}`} className="flex flex-col">
      <div className="relative aspect-square w-full rounded-xl overflow-hidden flex items-center justify-center mb-4">
        <PartPicture
          part={item.part}
          src={item.image_url ?? undefined}
          className="min-h-full min-w-full object-contain"
        />
      </div>

      <div className="flex flex-col grow justify-between text-left">
        <div>
          <Badge>
            <Label of={Product.Label[item.part as Product.Name]} />
          </Badge>
          <h3 className="mt-2 text-sm font-bold text-text leading-snug line-clamp-2 group-hover:text-accent-link transition-colors duration-200">
            {item.name}
          </h3>
        </div>

        <div className="mt-3 flex flex-row justify-between items-center text-sm text-text/65">
          <span>
            {t.rich("brand", { brand: <strong className="text-text/80">{item.brand}</strong> })}
          </span>
          <span className="text-accent-link font-semibold group-hover:underline">
            {t("details")} &rarr;
          </span>
        </div>
      </div>
    </SurfaceLink>
  );
}
