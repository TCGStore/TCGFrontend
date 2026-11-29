# Codegen lee el contrato desde el repo hermano (../TCGBackend/bff/schema.graphql).

.PHONY: install run build start lint typecheck codegen check

install:
	npm install

run:
	npm run dev

build:
	npm run build

start:
	npm start

lint:
	npm run lint

typecheck:
	npm run typecheck

# Regenera src/graphql/generated.ts. Correr cada vez que cambie schema.graphql o una operación.
codegen:
	npm run codegen

# Lo que debería pasar antes de abrir un PR.
check: codegen typecheck lint build
