# frontend

Next.js + Apollo Client. Solo se comunica con el BFF por GraphQL.

Incluye el catálogo, carrito, pedidos y el chat con el agente de IA.

## Correr en local

Requisitos: Node.js 22 o superior, y el BFF corriendo en `http://localhost:4000/graphql`
(`docker compose up -d` desde TCGBackend, con los datos cargados; ver su README).

```bash
cp .env.example .env.local   # solo si el BFF no está en localhost:4000
make install
make run                     # http://localhost:3000
```

El BFF acepta por defecto el origen `http://localhost:3000` (`CORS_ORIGINS`). Si el
frontend corre en otro puerto o dominio, hay que agregarlo ahí.

Para probar como staff: `admin@tcgstore.local` / `admin12345` (los valores de
`ADMIN_EMAIL` y `ADMIN_PASSWORD` del `.env` de TCGBackend).

## El contrato y el codegen

Todas las queries y mutaciones están en `src/graphql/operations/*.graphql`. A partir de
ellas y de `TCGBackend/bff/schema.graphql`, GraphQL Code Generator escribe
`src/graphql/generated.ts`: los tipos de cada operación y un documento tipado para
Apollo (`ProductsDocument`, `CartDocument`, …). Ese archivo **se sube al repo**, igual que
el código generado de catalog-service, así el proyecto compila sin el repo del backend.

```bash
make codegen                                               # desde ../TCGBackend/bff/schema.graphql
GRAPHQL_SCHEMA=http://localhost:4000/graphql make codegen  # o contra el BFF corriendo
```

Si una operación no calza con el schema (un campo que no existe, un argumento mal
escrito), el codegen falla. Por eso conviene correrlo cuando cambie `schema.graphql`.

Los componentes nunca usan genéricos a mano (`useQuery<...>`): importan el documento
generado y Apollo infiere los tipos.

## Estructura

```
src/
  app/                    una carpeta por ruta (App Router)
    page.tsx              portada: vitrinas de cartas y sellado, sets y energías
    catalogo/             búsqueda con filtros en la URL y paginación
    producto/[id]/        ficha, agregar al carrito y panel de staff
    carrito/  checkout/   carrito y confirmación con dirección de envío
    pedidos/  pedidos/[id]/  historial y detalle (consulta el estado mientras está PENDING)
    ingresar/  registro/  cuenta/  notificaciones/
    admin/                producto sellado esperando precio y edición de stock
    globals.css           tokens de diseño y estilos
  components/             header, tarjetas de producto, chat, formularios…
  graphql/
    operations/           las operaciones, agrupadas por área
    generated.ts          generado (no se edita a mano)
  lib/
    apollo.ts             cliente: header Authorization, caché y token vencido
    auth.tsx              sesión (useAuth): token, usuario, login y logout
    session.ts            el JWT en localStorage
    catalog.ts            etiquetas en español, energías y la lista de sets
    errors.ts             extensions.code del BFF → mensaje para el usuario
    format.ts             centavos → "US$24,99", fechas
```

## Decisiones

**Sesión.** El BFF autentica por header (`Authorization: Bearer <token>`), así que el JWT
se guarda en `localStorage` y las páginas que dependen del usuario se renderizan en el
navegador. Si el BFF responde `UNAUTHENTICATED` con un token guardado (venció o es
inválido), se borra y la sesión pasa a visitante, como pide `bff/README.md`. Al ingresar o
salir se reinicia la caché de Apollo, porque un admin ve productos sin precio que un
cliente no ve.

**Caché.** `Cart` no tiene id: se normaliza como una entrada única, así cada mutación del
carrito (`addToCart`, `updateCartItem`, `clearCart`) actualiza el contador del header sin
volver a pedir nada. `Stock` se identifica por `productId`, así que `setStock` actualiza
la ficha, el catálogo y el admin a la vez.

**Servicios caídos.** Las queries del catálogo usan `errorPolicy: "all"`: si
inventory-service no responde, `stock` llega `null` con un error, pero los productos se
muestran igual, con "Stock no disponible".

**Pedidos.** `checkout` devuelve el pedido en `PENDING`. La página del pedido consulta
`order(id)` cada 1,5 s hasta que la saga lo deja `CONFIRMED` o `CANCELLED`, y muestra el
motivo de la cancelación.

**Asistente.** El chat (`chat`) muestra una tarjeta por cada acción preparada, con
Confirmar (`confirmAction`) y Cancelar (`cancelAction`). Maneja las acciones vencidas
(`NOT_FOUND`), el carrito que cambió (`FAILED_PRECONDITION`) y el agente sin API key
(`SERVICE_UNAVAILABLE`). La conversación se guarda por usuario en `sessionStorage`.

**Sets.** El BFF no tiene una query que liste los sets, así que la lista está fija en
`src/lib/catalog.ts`, con los del import por defecto de catalog-service (151, Obsidian
Flames, Scarlet & Violet) y el sellado japonés del seed. Si se importan otros, se agregan
ahí.

**Producto sellado.** El seed no le pone imagen, así que se dibuja un empaque genérico con
el tipo y el set. Las imágenes de cartas vienen de `images.pokemontcg.io`, permitido en
`next.config.ts`.

## Docker

```bash
docker build -t tcg-frontend --build-arg NEXT_PUBLIC_GRAPHQL_URL=http://localhost:4000/graphql .
docker run -p 3000:3000 tcg-frontend
```

`NEXT_PUBLIC_GRAPHQL_URL` es la URL que usa **el navegador**, así que en Docker Compose
sigue siendo `http://localhost:4000/graphql` (no `http://bff:4000`). Para sumarlo al
`docker-compose.yml` de TCGBackend:

```yaml
  frontend:
    build:
      context: ../TCGFrontend
      args:
        NEXT_PUBLIC_GRAPHQL_URL: http://localhost:4000/graphql
    ports: ["3000:3000"]
    depends_on: [bff]
```

## Antes de un PR

```bash
make check   # codegen, typecheck, lint y build
```
