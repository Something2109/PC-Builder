import { AttributeRule, BuildFilterAttributes, BuildValidateResult } from "../../utils";
import { Infos, Products } from "../../../part";

type SocketRuleAttributes<K extends string, P extends Products> = {
  readonly mainboard_socket: readonly [Products.MAIN, Infos.MAIN_SPEC, "socket"];
} & {
  readonly [key in K]: readonly [P, Infos.CPU_BLOCK_SOCKET, "socket"];
};

/**
 * Create a rule checking that a CPU cooling product (cooler, AIO, CPU block)
 * supports the mainboard socket through its {@link Infos.CPU_BLOCK_SOCKET} list.
 *
 * @param name - The rule name (must be unique, results are keyed by it).
 * @param key - The attribute key of the cooling product's socket list.
 * @param product - The cooling product.
 * @param label - The human readable name of the cooling product used in messages.
 */
function createMainboardSocketRule<K extends string, P extends Products>(
  name: string,
  key: K,
  product: P,
  label: string
): AttributeRule<SocketRuleAttributes<K, P>> {
  const attributes = {
    mainboard_socket: [Products.MAIN, Infos.MAIN_SPEC, "socket"],
    [key]: [product, Infos.CPU_BLOCK_SOCKET, "socket"],
  } as unknown as SocketRuleAttributes<K, P>;

  return {
    name,

    attributes,

    validate(build) {
      const mainboard_socket = build.mainboard_socket as string | undefined;
      const sockets = (build as Record<string, unknown>)[key] as (string | undefined)[] | undefined;
      const result: Record<string, string> = {};

      if (!mainboard_socket) {
        result.mainboard_socket = "Mainboard socket is not specified.";
      }

      if (!sockets?.length) {
        result[key] = `${label} socket is not specified.`;
      }

      if (!mainboard_socket || !sockets?.length)
        return { missing: result as BuildValidateResult<SocketRuleAttributes<K, P>> };

      if (!sockets.includes(mainboard_socket)) {
        return `The mainboard ${mainboard_socket} socket is not compatible with the ${label}.`;
      }

      return;
    },

    filter(build) {
      const mainboard_socket = build.mainboard_socket as string | undefined;
      const sockets = (build as Record<string, unknown>)[key] as (string | undefined)[] | undefined;
      const result: Record<string, string[]> = {};

      if (mainboard_socket) {
        result[key] = [mainboard_socket];
      }

      if (sockets && sockets.length > 0) {
        result.mainboard_socket = sockets.filter(
          (socket): socket is string => socket !== undefined
        );
      }

      return result as BuildFilterAttributes<SocketRuleAttributes<K, P>>;
    },
  };
}

export default createMainboardSocketRule;
