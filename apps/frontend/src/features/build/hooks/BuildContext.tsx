"use client";

import Build from "@pc-builder/shared/build";
import Part, { Products } from "@pc-builder/shared/part";
import { createContext, useContext, useEffect, useReducer, useState } from "react";

import { SavedRef, loadBuild, loadSavedRef, saveBuild, storeSavedRef } from "../utils/storage";

type DetailMapping<T = Part.DTO> = {
  [key in Products]?: T[];
};

const ArrayProducts = new Set<Products>([
  Products.GRAPHIC_CARD,
  Products.RAM,
  Products.SSD,
  Products.HDD,
  Products.FAN,
  Products.ACCESSORY,
]);

/** Whether a build can hold several parts of the product. */
const isMultiple = (product: Products) => ArrayProducts.has(product);

/** The products of a build, in the order they are chosen. */
const BuildProducts = [
  Products.CPU,
  Products.GRAPHIC_CARD,
  Products.MAIN,
  Products.RAM,
  Products.SSD,
  Products.HDD,
  Products.PSU,
  Products.CASE,
  Products.FAN,
  Products.COOLER,
  Products.AIO,
  Products.CPU_BLOCK,
  Products.RADIATOR,
  Products.PUMP,
  Products.ACCESSORY,
];

class BuildDetailBuilder {
  private details: DetailMapping<Part.Summary> = {};

  constructor(details: Build.Details<Part.Summary>) {
    this.replace(details);
  }

  replace(details: Build.Details<Part.Summary>) {
    this.details = Object.values(Products).reduce((acc, product) => {
      if (Array.isArray(details[product])) {
        acc[product] = [...details[product]];
      } else {
        acc[product] = details[product] ? [details[product]] : [];
      }

      return acc;
    }, {} as DetailMapping<Part.Summary>);
  }

  add(product: Products, summary: Part.Summary) {
    // A single product (CPU, mainboard...) only holds one part.
    if (!ArrayProducts.has(product) && (this.details[product]?.length ?? 0) > 0) {
      return undefined;
    }

    this.details[product] ??= [];

    this.details[product].push(summary);

    return summary;
  }

  remove(product: Products, summary: Part.Summary) {
    if (!this.details[product]) return undefined;

    const index = this.details[product].indexOf(summary);
    if (index > -1) {
      this.details[product].splice(index, 1);

      if (this.details[product].length === 0) delete this.details[product];

      return summary;
    }

    return undefined;
  }

  clear() {
    Object.values(Products).forEach((product) => {
      delete this.details[product];
    });
  }

  list(): Build.List {
    const entries = Object.entries(this.details)
      .map(([key, values]) => {
        const list = values.map((val) => val.id);

        if (ArrayProducts.has(key as Products)) return [key, list];

        return [key, list[0]];
      })
      .filter(([, list]) => list && (Array.isArray(list) ? list.length > 0 : true));

    return Object.fromEntries(entries);
  }

  detail(): Build.Details<Part.Summary> {
    const entries = Object.entries(this.details)
      .map(([key, list]) => {
        // A new array each time, so the tables showing it notice the change.
        if (ArrayProducts.has(key as Products)) return [key, [...list]];

        return [key, list[0]];
      })
      .filter(([, list]) => list && (Array.isArray(list) ? list.length > 0 : true));

    return Object.fromEntries(entries);
  }
}

function useBuildDetails(defaultValue: Build.Details<Part.Summary>) {
  const [builder] = useState(() => new BuildDetailBuilder(defaultValue));
  const [{ details, list }, setDetails] = useReducer(
    () => ({ details: builder.detail(), list: builder.list() }),
    null,
    () => ({ details: builder.detail(), list: builder.list() })
  );

  // The server cannot read the saved build, so it is restored after the first render.
  const [restored, setRestored] = useState(false);
  const [saved, setSaved] = useState<SavedRef | null>(null);

  useEffect(() => {
    builder.replace(loadBuild());
    // Reading it earlier would not match the page of the server.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSaved(loadSavedRef());
    setDetails();
    setRestored(true);
  }, [builder]);

  useEffect(() => {
    if (restored) saveBuild(details);
  }, [restored, details]);

  useEffect(() => {
    if (restored) storeSavedRef(saved);
  }, [restored, saved]);

  const add = (summary: Part.Summary) => {
    const result = builder.add(summary.part, summary);
    if (result) setDetails();
  };

  const remove = (summary: Part.Summary) => {
    const result = builder.remove(summary.part, summary);
    if (result) setDetails();
  };

  const clear = () => {
    builder.clear();
    setSaved(null);
    setDetails();
  };

  const open = (details: Build.Details<Part.Summary>, saved: SavedRef | null) => {
    builder.replace(details);
    setSaved(saved);
    setDetails();
  };

  return { details, list, saved, add, remove, clear, open, setSaved } as const;
}

type BuildContext = {
  details: Build.Details<Part.Summary>;
  list: Build.List;
  /** The build of the account being edited, or null for one not saved yet. */
  saved: SavedRef | null;
  add: (p: Part.Summary) => void;
  remove: (p: Part.Summary) => void;
  clear: () => void;
  /** Replace every part. */
  open: (details: Build.Details<Part.Summary>, saved: SavedRef | null) => void;
  setSaved: (saved: SavedRef | null) => void;
};

const BuildPartContext = createContext<BuildContext>({
  details: {},
  list: {},
  saved: null,
  add: () => {},
  remove: () => {},
  clear: () => {},
  open: () => {},
  setSaved: () => {},
});

function BuildProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  const buildDetail = useBuildDetails({});

  return <BuildPartContext.Provider value={buildDetail}>{children}</BuildPartContext.Provider>;
}

function useBuildContext() {
  return useContext(BuildPartContext);
}

export { BuildProducts, BuildProvider, isMultiple, useBuildContext };
