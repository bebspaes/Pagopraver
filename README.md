# Pago Pra Ver

App de alertas de shows internacionais no Brasil: agenda com filtros, contagem regressiva para pré-vendas, boatos com termômetro, votação "Quero que venha" e perfil com artistas seguidos e planos.

É um app web instalável (PWA): funciona no navegador e pode ser adicionado à tela inicial do celular.

## Publicar

O app é publicado pela Cloudflare (arquivo `wrangler.jsonc`), no domínio pagopravershows.com.br. Os arquivos do site ficam em `public/`.

### Alternativa: GitHub Pages

1. Suba estes arquivos na raiz do repositório.
2. No GitHub, vá em **Settings → Pages**.
3. Em **Source**, escolha **Deploy from a branch**, branch `main`, pasta `/ (root)`, e salve.
4. Em 1 ou 2 minutos o app fica no ar em `https://bebspaes.github.io/pagopraver/`.

## Instalar no celular

- **Android (Chrome):** abra o link, toque no menu ⋮ e em **Instalar app**.
- **iPhone (Safari):** abra o link, toque em **Compartilhar** e em **Adicionar à Tela de Início**.

## Arquivos

| Arquivo | Para que serve |
|---|---|
| `public/index.html` | O app inteiro (telas, estilo, dados e lógica) |
| `public/manifest.webmanifest` | Nome, cores e ícones para instalar no celular |
| `public/sw.js` | Guarda o app no aparelho para abrir rápido e sem internet |
| `public/icons/` | Ícones do app |
| `wrangler.jsonc` | Configuração da Cloudflare |

## Atualizar a agenda

Os shows e boatos ficam na constante `DATA` dentro do `public/index.html`. Cada show tem artista (`a`), evento (`e`), gênero (`g`), data (`d`), cidade (`c`), local (`v`), preço (`p`), situação da venda (`s`) e bilheteria (`tp`).

A atualização diária segue o passo a passo do [ROTINA.md](ROTINA.md) e usa `ferramentas/agenda.py`, que valida os dados, atualiza a data mostrada no app e sobe a versão do cache no `public/sw.js` para os celulares baixarem a agenda nova. Cada dia fica registrado em `atualizacoes/`.

## Limites desta versão

- A agenda é atualizada por pull request; só entra no ar depois do merge no `main`.
- Votos, artistas seguidos e plano ficam salvos só no aparelho de cada pessoa.
- Os alertas aparecem dentro do app; notificações no celular precisam de um servidor.
