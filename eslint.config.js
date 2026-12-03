const js = require("@eslint/js");
const globals = require("globals");

module.exports = [
  // Не перевіряти згенеровану документацію та залежності
  { ignores: ["docs/**", "node_modules/**"] },

  js.configs.recommended,

  // Сам конфіг (Node, CommonJS)
  {
    files: ["eslint.config.js"],
    languageOptions: {
      sourceType: "commonjs",
      globals: globals.node,
    },
  },

  // Код проєкту: працює і в браузері, і в Node (тести)
  {
    files: ["js/**/*.js"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "script",
      globals: { ...globals.browser, ...globals.node },
    },
    rules: {
      "no-unused-vars": "warn",
    },
  },

  // Тести (Node, CommonJS)
  {
    files: ["tests/**/*.js"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "commonjs",
      globals: globals.node,
    },
  },
];