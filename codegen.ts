import type { CodegenConfig } from "@graphql-codegen/cli";

// El contrato es TCGBackend/bff/schema.graphql (repo hermano, ver README).
// Con el BFF corriendo también sirve: GRAPHQL_SCHEMA=http://localhost:4000/graphql npm run codegen
const schema = process.env.GRAPHQL_SCHEMA ?? "../TCGBackend/bff/schema.graphql";

const config: CodegenConfig = {
  overwrite: true,
  schema,
  documents: ["src/graphql/operations/**/*.graphql"],
  generates: {
    "src/graphql/generated.ts": {
      plugins: ["typescript-operations", "typed-document-node"],
      config: {
        avoidOptionals: { field: true, inputValue: false },
        defaultScalarType: "unknown",
        nonOptionalTypename: true,
        skipTypeNameForRoot: true,
        enumsAsTypes: true,
        useTypeImports: true,
      },
    },
  },
};

export default config;
