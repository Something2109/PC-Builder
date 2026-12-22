module.exports = {
  moduleFileExtensions: ["js", "json", "ts"],
  rootDir: ".",
  testRegex: ".*\\.spec\\.ts$",
  transform: {
    // TS151002: ts-jest warns on every file about the Node16 module kind of the tsconfig
    "^.+\\.(t|j)s$": ["ts-jest", { diagnostics: { ignoreCodes: [151002] } }],
  },
  collectCoverageFrom: ["src/**/*.(t|j)s"],
  coverageDirectory: "./coverage",
  testEnvironment: "node",
  moduleNameMapper: {
    "^src/(.*)$": "<rootDir>/src/$1",
    "^@/models/(.*)$": "<rootDir>/models/$1",
    "^@pc-builder/shared$": "<rootDir>/../../packages/shared",
    "^@pc-builder/shared/(.*)$": "<rootDir>/../../packages/shared/$1",
  },
};
