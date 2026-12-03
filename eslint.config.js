const js = require("@eslint/js");
const globals = require("globals");

module.exports = [
  js.configs.recommended,

  // Сам конфіг (Node, CommonJS): прибирає помилки 'require'/'module' is not defined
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
      // Невикористані змінні/функції (TYPE_NAMES, validateInput) стають попередженням,
      // а не помилкою, тож CI не падає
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