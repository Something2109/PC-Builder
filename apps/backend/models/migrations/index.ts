import { QueryInterface } from "sequelize";
import { RunnableMigration } from "umzug";

import * as Baseline from "./0001-baseline";
import * as UserSession from "./0002-user-session";
import * as SavedBuild from "./0003-saved-build";
import * as RetailMatch from "./0004-retail-match";

/**
 * Every migration, in order.
 * Add a new file `NNNN-description.ts` exporting `up` and `down`, then list it here.
 * A released migration must never be edited: write a new one instead.
 */
const Migrations: RunnableMigration<QueryInterface>[] = [
  { name: "0001-baseline", up: Baseline.up, down: Baseline.down },
  { name: "0002-user-session", up: UserSession.up, down: UserSession.down },
  { name: "0003-saved-build", up: SavedBuild.up, down: SavedBuild.down },
  { name: "0004-retail-match", up: RetailMatch.up, down: RetailMatch.down },
];

export default Migrations;
