module.exports = {
  moduleFileExtensions: ["js", "json", "ts"],
  rootDir: ".",
  testRegex: "src/.*\\.spec\\.ts$",
  transform: {
    // TS151002: ts-jest warns on every file about the Node16 module kind of the tsconfig
    "^.+\\.ts$": ["ts-jest", { diagnostics: { ignoreCodes: [151002] } }],
  },
  testEnvironment: "node",
  moduleNameMapper: {
    "^@pc-builder/shared$": "<rootDir>/../../packages/shared",
    "^@pc-builder/shared/(.*)$": "<rootDir>/../../packages/shared/$1",
  },
};
