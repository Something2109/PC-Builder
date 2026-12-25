import { Injectable, OnApplicationBootstrap } from "@nestjs/common";
import { ModuleRef } from "@nestjs/core";
import { InjectModel } from "@nestjs/sequelize";
import {
  IAliasRegistry,
  ResolvedTarget,
  HeuristicConfig,
  SELF_ATTRIBUTE,
} from "@pc-builder/shared/part";
import { normalizeKey } from "@pc-builder/shared/part/mapper/utils";

import AliasEntry from "@/models/alias/AliasEntry.entity";

import { AliasSeedService } from "./alias-seed.service";

/** The product of the aliases shared by every part (name, brand...). */
export const BASIC_PRODUCT = "basic";

type AliasKey = Pick<AliasEntry, "product" | "info" | "attribute" | "alias">;

@Injectable()
export class DbAliasRegistry implements IAliasRegistry, OnApplicationBootstrap {
  // In-memory cache
  private basicForward: Record<string, string[]> = {};
  private productForward: Record<string, Record<string, Record<string, string[]>>> = {};

  private basicReverse: Map<string, string> = new Map();
  private productReverse: Record<string, Map<string, ResolvedTarget[]>> = {};

  private productTargetsCache: Record<string, ResolvedTarget[]> = {};

  private config: HeuristicConfig = {
    levenshteinThreshold: 2,
    minSubstringLength: 2,
  };

  private seedService!: AliasSeedService;

  constructor(
    @InjectModel(AliasEntry)
    private aliasModel: typeof AliasEntry,
    private moduleRef: ModuleRef
  ) {}

  // After every module init, so the database migrations (MigrationService) have run.
  async onApplicationBootstrap(): Promise<void> {
    this.seedService = this.moduleRef.get(AliasSeedService, { strict: false });
    await this.seedService.seedIfNeeded();
    await this.loadFromDb();
  }

  // ── Phase 2 Lookups ──────────────────────────────────────────────

  public resolveKey(product: string, normalizedKey: string): ResolvedTarget[] | undefined {
    const index = this.productReverse[product];
    if (!index) return undefined;
    return index.get(normalizedKey);
  }

  public resolveBasicKey(normalizedKey: string): string | undefined {
    return this.basicReverse.get(normalizedKey);
  }

  // ── Forward Lookups ──────────────────────────────────────────────

  public getInfoAliases(product: string, info: string): string[] {
    return this.productForward[product]?.[info]?.[SELF_ATTRIBUTE] || [];
  }

  public getAttributeAliases(product: string, info: string, attribute: string): string[] {
    return this.productForward[product]?.[info]?.[attribute] || [];
  }

  public getBasicAliases(attribute: string): string[] {
    return this.basicForward[attribute] || [];
  }

  public getProductTargets(product: string): ResolvedTarget[] {
    if (this.productTargetsCache[product]) {
      return this.productTargetsCache[product];
    }

    const targets: ResolvedTarget[] = [];
    const infos = this.productForward[product];
    if (infos) {
      for (const [infoName, attrs] of Object.entries(infos)) {
        for (const attrName of Object.keys(attrs)) {
          targets.push({ info: infoName, attribute: attrName });
        }
      }
    }

    this.productTargetsCache[product] = targets;
    return targets;
  }

  public getBasicTargets(): string[] {
    return Object.keys(this.basicForward);
  }

  // ── Registration ─────────────────────────────────────────────────

  public async addAlias(
    product: string,
    info: string,
    attribute: string,
    alias: string
  ): Promise<void> {
    const normAlias = normalizeKey(alias);
    if (!normAlias) return;

    // 1. Persist to DB using upsert
    await this.aliasModel.upsert({
      product,
      info,
      attribute,
      alias: normAlias,
      source: "learned",
      frequency: 1,
      confidence: 1.0,
    });

    // 2. Update in-memory cache
    this.remember({ product, info, attribute, alias: normAlias });
  }

  /** Add an alias, already in the database, to the memory. */
  public remember({ product, info, attribute, alias }: AliasKey): void {
    const normAlias = normalizeKey(alias);
    if (!normAlias) return;

    if (product === BASIC_PRODUCT) {
      if (!this.basicForward[attribute]) this.basicForward[attribute] = [];
      if (!this.basicForward[attribute].includes(normAlias)) {
        this.basicForward[attribute].push(normAlias);
      }
      this.basicReverse.set(normAlias, attribute);
      return;
    }

    if (!this.productForward[product]) this.productForward[product] = {};
    if (!this.productForward[product][info]) this.productForward[product][info] = {};
    if (!this.productForward[product][info][attribute])
      this.productForward[product][info][attribute] = [];

    if (!this.productForward[product][info][attribute].includes(normAlias)) {
      this.productForward[product][info][attribute].push(normAlias);
    }

    this.addToReverseIndex(product, normAlias, { info, attribute });
    delete this.productTargetsCache[product];
  }

  public async addInfoAlias(product: string, info: string, alias: string): Promise<void> {
    await this.addAlias(product, info, SELF_ATTRIBUTE, alias);
  }

  public async addBasicAlias(attribute: string, alias: string): Promise<void> {
    const normAlias = normalizeKey(alias);
    if (!normAlias) return;

    // 1. Persist to DB using upsert
    await this.aliasModel.upsert({
      product: BASIC_PRODUCT,
      info: "",
      attribute,
      alias: normAlias,
      source: "learned",
      frequency: 1,
      confidence: 1.0,
    });

    // 2. Update in-memory cache
    this.remember({ product: BASIC_PRODUCT, info: "", attribute, alias: normAlias });
  }

  /** Remove an alias, no longer in the database, from the memory. */
  public async forget({ product, info, attribute, alias }: AliasKey): Promise<void> {
    if (product === BASIC_PRODUCT) await this.removeBasicAlias(attribute, alias);
    else await this.removeAlias(product, info, attribute, alias);
  }

  public async removeAlias(
    product: string,
    info: string,
    attribute: string,
    alias: string
  ): Promise<void> {
    const normAlias = normalizeKey(alias);
    if (!normAlias) return;

    // Update in-memory cache
    if (this.productForward[product]?.[info]?.[attribute]) {
      this.productForward[product][info][attribute] = this.productForward[product][info][
        attribute
      ].filter((a) => a !== alias && normalizeKey(a) !== normAlias);
    }

    const index = this.productReverse[product];
    if (index) {
      const targets = index.get(normAlias);
      if (targets) {
        const filtered = targets.filter((t) => !(t.info === info && t.attribute === attribute));
        if (filtered.length > 0) {
          index.set(normAlias, filtered);
        } else {
          index.delete(normAlias);
        }
      }
    }

    delete this.productTargetsCache[product];
  }

  public async removeInfoAlias(product: string, info: string, alias: string): Promise<void> {
    await this.removeAlias(product, info, SELF_ATTRIBUTE, alias);
  }

  public async removeBasicAlias(attribute: string, alias: string): Promise<void> {
    const normAlias = normalizeKey(alias);
    if (!normAlias) return;

    if (this.basicForward[attribute]) {
      this.basicForward[attribute] = this.basicForward[attribute].filter(
        (a) => a !== alias && normalizeKey(a) !== normAlias
      );
    }

    if (this.basicReverse.get(normAlias) === attribute) {
      this.basicReverse.delete(normAlias);
    }
  }

  // ── Config ───────────────────────────────────────────────────────

  public getConfig(): HeuristicConfig {
    return { ...this.config };
  }

  public setConfig(newConfig: Partial<HeuristicConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }

  // ── Reset & Build ────────────────────────────────────────────────

  public async reset(): Promise<void> {
    await this.loadFromDb();
  }

  private async loadFromDb(): Promise<void> {
    const entries = await this.aliasModel.findAll();

    this.basicForward = {};
    this.basicReverse.clear();
    this.productForward = {};
    this.productReverse = {};
    this.productTargetsCache = {};

    for (const entry of entries) {
      const { product, info, attribute, alias } = entry;
      const normAlias = normalizeKey(alias);
      if (!normAlias) continue;

      if (product === BASIC_PRODUCT) {
        if (!this.basicForward[attribute]) {
          this.basicForward[attribute] = [];
        }
        if (!this.basicForward[attribute].includes(alias)) {
          this.basicForward[attribute].push(alias);
        }

        this.basicReverse.set(normAlias, attribute);
        this.basicReverse.set(normalizeKey(attribute), attribute);
      } else {
        if (!this.productForward[product]) this.productForward[product] = {};
        if (!this.productForward[product][info]) this.productForward[product][info] = {};
        if (!this.productForward[product][info][attribute]) {
          this.productForward[product][info][attribute] = [];
        }
        if (!this.productForward[product][info][attribute].includes(alias)) {
          this.productForward[product][info][attribute].push(alias);
        }

        const target = { info, attribute };
        this.addToReverseIndex(product, normAlias, target);

        const normAttr =
          attribute === SELF_ATTRIBUTE ? normalizeKey(info) : normalizeKey(attribute);
        this.addToReverseIndex(product, normAttr, target);
      }
    }
  }

  private addToReverseIndex(product: string, normAlias: string, target: ResolvedTarget): void {
    if (!this.productReverse[product]) {
      this.productReverse[product] = new Map();
    }

    const existing = this.productReverse[product].get(normAlias);
    if (existing) {
      const isDuplicate = existing.some(
        (t) => t.info === target.info && t.attribute === target.attribute
      );
      if (!isDuplicate) {
        existing.push(target);
      }
    } else {
      this.productReverse[product].set(normAlias, [target]);
    }
  }
}
