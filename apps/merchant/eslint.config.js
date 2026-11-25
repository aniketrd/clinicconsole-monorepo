const { defineConfig, globalIgnores } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");

module.exports = defineConfig([
  globalIgnores(["dist/*", "example/*"]),
  expoConfig,
  {
    // The package root pulls every Lucide icon into the bundle. Icons come
    // from src/components/icons.ts, which imports each one from its own file.
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/components/icons.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "lucide-react-native",
              message: "Import icons from @/components/icons.",
              allowTypeImports: true,
            },
          ],
        },
      ],
    },
  },
  {
    // gluestack writes these files (npx gluestack-ui add), split imports included; they
    // aren't edited by hand, so this style rule only adds noise there.
    files: ["src/components/ui/**"],
    rules: { "import/no-duplicates": "off" },
  },
  {
    // i18n.use and i18n.changeLanguage set up and switch the shared instance on purpose.
    files: ["src/lib/i18n.ts"],
    rules: { "import/no-named-as-default-member": "off" },
  },
]);
