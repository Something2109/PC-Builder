import { Infos, Products } from "../../../part";
import { issue } from "../../issue/code";
import { AttributeRule, BuildFilterAttributes, missingSpecs } from "../../utils";

type SocketRuleAttributes<K extends string, P extends Products> = {
  readonly mainboard_socket: readonly [Products.MAIN, Infos.MAIN_SPEC, "socket"];
} & {
  readonly [key in K]: readonly [P, Infos.CPU_BLOCK_SOCKET, "socket"];
};

/**
 * Create a rule checking that a CPU cooling product (cooler, AIO, CPU block)
 * supports the mainboard socket through its {@link Infos.CPU_BLOCK_SOCKET} list.
 *
 * @param name - The rule name (must be unique).
 * @param key - The attribute key of the cooling product's socket list.
 * @param product - The cooling product.
 */
function createMainboardSocketRule<K extends string, P extends Products>(
  name: string,
  key: K,
  product: P
): AttributeRule<SocketRuleAttributes<K, P>> {
  type Key = keyof SocketRuleAttributes<K, P> & string;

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

      if (!mainboard_socket || !sockets?.length)
        return missingSpecs(attributes, build, ["mainboard_socket", key]);

      if (sockets.includes(mainboard_socket)) return [];

      return [
        issue<"COOLER_SOCKET_UNSUPPORTED", Key>(
          "COOLER_SOCKET_UNSUPPORTED",
          { product, mainboardSocket: mainboard_socket },
          { attribute: "mainboard_socket" },
          { attribute: key }
        ),
      ];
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
