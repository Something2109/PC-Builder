/** The packages jsdom requires that only have ES modules, which jest cannot load as they are. */
const ES_MODULES = [
  "@exodus",
  "bcp-47",
  "bcp-47-match",
  "character-entities",
  "entities",
  "is-alphabetical",
  "is-alphanumerical",
  "is-decimal",
  "parse5",
  "parse5-parser-stream",
];

module.exports = {
  moduleFileExtensions: ["js", "json", "ts"],
  rootDir: ".",
  testRegex: "src/.*\\.spec\\.ts$",
  transform: {
    // TS151002: ts-jest warns on every file about the Node16 module kind of the tsconfig
    "^.+\\.ts$": ["ts-jest", { diagnostics: { ignoreCodes: [151002] } }],
    "node_modules[/\\\\].+\\.js$": [
      "ts-jest",
      {
        diagnostics: false,
        isolatedModules: true,
        tsconfig: {
          allowJs: true,
          module: "CommonJS",
          moduleResolution: "Node10",
          target: "ES2022",
        },
      },
    ],
  },
  transformIgnorePatterns: [`[/\\\\]node_modules[/\\\\](?!(?:${ES_MODULES.join("|")})[/\\\\])`],
  testEnvironment: "node",
  moduleNameMapper: {
    "^@pc-builder/shared$": "<rootDir>/../../packages/shared",
    "^@pc-builder/shared/(.*)$": "<rootDir>/../../packages/shared/$1",
  },
};
