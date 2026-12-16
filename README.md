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

## Fotos e anúncios oficiais (public/midia.json)

Edite pelo próprio GitHub: abra `public/midia.json`, toque no lápis (Edit), faça a mudança e toque em **Commit changes**. O site atualiza sozinho em 1 ou 2 minutos.

Cada artista tem uma entrada, com o nome igual ao da agenda:

```json
"Foo Fighters": {
  "instagram": "https://www.instagram.com/p/CODIGO/",
  "youtube": "https://www.youtube.com/watch?v=CODIGO",
  "foto": {
    "src": "https://upload.wikimedia.org/wikipedia/commons/...",
    "credito": "Nome do fotógrafo",
    "licenca": "CC BY-SA 4.0",
    "pagina": "https://commons.wikimedia.org/wiki/File:..."
  }
}
```

- Todos os campos são opcionais.
- **instagram / youtube:** só links de perfis oficiais (artista, produtora, festival). Aparecem na ficha do show e só carregam quando a pessoa toca.
- **foto:** só do Wikimedia Commons, com licença livre. Na página da foto no Commons, toque na imagem e copie o link direto (começa com `https://upload.wikimedia.org/`) para `src`; o autor vai em `credito`, a licença em `licenca` e o endereço da página em `pagina`. A foto aparece só na ficha do show, com o crédito embaixo.
- Separe as entradas com vírgula e confira as aspas: se o arquivo tiver erro, o app simplesmente ignora a mídia.

## Servidor e notificações (src/worker.js)

O site roda na Cloudflare com um pequeno servidor (`src/worker.js`, configurado em `wrangler.jsonc`):

- **/api/** — cadastro dos aparelhos que ativaram notificações, preferências e caixa de mensagens.
- **A cada 10 minutos** o servidor lê a agenda do próprio site (`public/index.html`), compara com a última leitura e envia avisos:
  - show novo de um artista seguido (todos os planos);
  - data extra de quem já tinha show, lembrete de pré-venda (véspera e 1 hora antes) e boato que esquentou (plano Fã).
- Os dados ficam num Durable Object com SQLite, dentro da própria conta Cloudflare. As chaves de notificação (VAPID) são geradas e guardadas pelo servidor: não há segredo para configurar.
- No plano grátis da Cloudflare, cada rodada envia até 40 notificações; o resto vai na rodada seguinte.

Para testar no computador: `npm install` e `npx wrangler dev`.
