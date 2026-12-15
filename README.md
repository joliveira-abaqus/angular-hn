# React HN

Cliente Progressive Web App (PWA) para o Hacker News construído com **React 18**, **TypeScript** e **Vite**.

## Recursos

- **Feeds paginados:** `news`, `newest`, `show`, `ask` e `jobs` (`/:feedType/:page`), com redirecionamento de `/` para `/news/1`.
- **Detalhes e comentários aninhados:** visualização de stories, enquetes (polls) com barras de votação e árvore recursiva de comentários recolhíveis (`/item/:id`).
- **Perfil de usuário:** visualização de karma, data de criação e biografia (`/user/:id`).
- **Configurações e temas:** preferências persistidas em `localStorage` (tema `Default`, `Night`, `Black (AMOLED)`, tamanho de fonte, espaçamento da lista e abrir links em nova aba), com detecção automática de `prefers-color-scheme: dark`.
- **Suporte offline (PWA):** Service Worker gerado com `vite-plugin-pwa` (Workbox) fazendo precache do App Shell e cache em runtime das requisições à API e assets estáticos.
- **Deploy Firebase:** configurado via `firebase.json` apontando para `dist/`.

## Scripts

```bash
# Instalar dependências
npm install

# Servidor de desenvolvimento (Vite)
npm run dev

# Build de produção + Service Worker (saída em dist/)
npm run build

# Visualizar build de produção localmente (inclui Service Worker)
npm run preview

# Lint com ESLint
npm run lint

# Testes unitários (Vitest + React Testing Library)
npm test

# Testes E2E (Playwright)
npm run test:e2e
```

## Estrutura do projeto

- `src/core/`: `Header`, `Footer`, `Settings`
- `src/feeds/`: `Feed`, `Item`
- `src/item-details/`: `ItemDetails`, `Comment` (recursivo)
- `src/user/`: `User`
- `src/shared/`: `services/hackernews-api.ts`, `context/SettingsContext.tsx`, `models/`, `utils/`, `components/` (`Loader`, `ErrorMessage`), `scss/`
- `src/assets/` e `src/manifest.json`: ícones, imagens e manifesto PWA
- `e2e/`: testes ponta a ponta com Playwright
