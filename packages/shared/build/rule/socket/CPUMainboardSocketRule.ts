import { Infos, Products } from "../../../part";
import { IssueDraft, issue } from "../../issue/code";
import { AttributeRule, missingSpecs } from "../../utils";

const attributes = {
  cpu_socket: [Products.CPU, Infos.CPU_SPEC, "socket"],
  mainboard_socket: [Products.MAIN, Infos.MAIN_SPEC, "socket"],
} as const;

type Key = keyof typeof attributes;

/** A processor sold for several sockets has them in one value: `LGA775, PGA478`. */
const splitSockets = (sockets: string) => sockets.split(",").map((socket) => socket.trim());

const CPUMainboardSocketRule: AttributeRule<typeof attributes> = {
  name: "CPU Mainboard Socket Compatibility Rule",

  attributes,

  validate(build) {
    const { cpu_socket, mainboard_socket } = build;

    if (!cpu_socket || !mainboard_socket)
      return missingSpecs(attributes, build, ["cpu_socket", "mainboard_socket"]);

    const issues: IssueDraft<Key>[] = [];

    if (!splitSockets(cpu_socket).includes(mainboard_socket)) {
      issues.push(
        issue(
          "CPU_SOCKET_MISMATCH",
          { cpuSocket: cpu_socket, mainboardSocket: mainboard_socket },
          { attribute: "cpu_socket" },
          { attribute: "mainboard_socket" }
        )
      );
    }

    return issues;
  },

  filter(build) {
    const { cpu_socket, mainboard_socket } = build;
    const result: ReturnType<typeof this.filter> = {};

    if (cpu_socket) {
      result.mainboard_socket = splitSockets(cpu_socket);
    }

    if (mainboard_socket) {
      result.cpu_socket = [mainboard_socket];
    }

    return result;
  },
};

export default CPUMainboardSocketRule;
