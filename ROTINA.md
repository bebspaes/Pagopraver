# Rotina diária da agenda

Passo a passo para atualizar shows internacionais e boatos no Pago Pra Ver uma vez por dia. Foi escrito para uma sessão que começa do zero, sem nenhuma conversa anterior.

## O que é a agenda

- Os itens ficam numa linha só do `public/index.html`: `const DATA = [...]`. Não edite essa linha à mão; use `ferramentas/agenda.py`.
- Campos de cada item: `id`, `a` artista, `e` evento ou turnê, `g` gênero, `st` (`confirmado` ou `boato`), `d` data AAAA-MM-DD, `dl` texto da data (obrigatório em boato), `c` cidade, `uf`, `v` local, `vt` tipo de local (`estadio`, `arena`, `casa_de_show`, `festival`, `outro`), `p` preço, `s` venda (`a_venda`, `em_breve`, `esgotado`, `sem_venda`, `desconhecido`), `ns` início da próxima venda AAAA-MM-DDTHH:MM no horário de Brasília, `nl` nome dessa venda, `tp` bilheteria, `n` nota curta, `src` fonte (só o domínio, sem link), `u` link oficial da página de venda do show (opcional; só em domínios de bilheteria como ticketmaster.com.br, eventim.com.br, sympla.com.br, feverup.com, livepass.com.br; nunca revenda nem encurtador), `t` termômetro do boato (`quente`, `morno`, `frio`), `cx` (`cancelado` ou `adiado`, opcional) e `od` data antiga de um show adiado (opcional). `h` horário de início do show e `hp` abertura dos portões, no formato HH:MM (opcionais; preencha quando a bilheteria ou a produtora divulgar, porque entram no evento da agenda do celular).
- `sg` subgênero: obrigatório em todo show de `Rock`, `Metal` ou `Indie` (no app os três formam o grupo Rock). Use um destes, pelo estilo principal do artista: `Clássico e hard rock`, `Progressivo`, `Heavy metal`, `Thrash e extremo`, `Metalcore e nu metal`, `Punk e hardcore`, `Alternativo`, `Grunge`, `Stoner e psicodelia`, `Indie`, `Pós-punk e gótico`. Se o mesmo artista já está na agenda, repita o `sg` dele.
- Gêneros aceitos: Rock, Metal, Pop, Latino, Eletrônica, Hip hop, R&B/Soul, Indie, Folk, K-pop, Clássico, Jazz/World, Reggae, Variados.
- Classificação de gênero (revisão de 01/01/2027, a pedido de Bernardo): classifique pelo som predominante do artista, não pelo festival. DJ/produtor de pista vai para Eletrônica; funk/rap/grime para Hip hop; hardcore/punk para Rock; MPB/indie pop/shoegaze para Indie; R&B/soul para R&B/Soul; tenor/piano neoclássico/orquestra para Clássico; jazz, afrobeat e world music para Jazz/World; reggae/dancehall para Reggae. **Variados é só para o que não é show musical classificável** (ex.: fan meeting) — não use como gaveta de artista desconhecido; pesquise o gênero antes.
- Um show por cidade e data. Festival: um item por artista internacional anunciado.
- O site é publicado pela Cloudflare a partir do branch `main` (pasta `public/`). Toda atualização vai num pull request, e você mesmo faz o merge depois de `conferir` passar: em 14/12 e 16/12/2026 Bernardo autorizou publicar sem esperar a aprovação dele. Nunca faça commit direto no `main`, force push nem reescreva o histórico.

## Fontes

Shows confirmados (anúncio oficial, data e cidade definidas):
- Agendas: billboard.com.br (agenda de shows internacionais), portalpopline.com.br, rollingstone.com.br, omelete.com.br.
- Notícias: g1, Folha, Estadão, UOL, CNN Brasil, Exame e jornais das cidades (Tribuna PR, O Povo, Correio, Itatiaia e outros).
- Bilheterias, para conferir venda e preço: Eventim, Ticketmaster Brasil, Tickets For Fun, Fever, Sympla, Bilheteria Digital, Clube do Ingresso, Fastix, Ticket360, Shotgun, Ingresso de Vantagens.

Boatos (sem anúncio oficial):
- quenty.com.br, portalpopmais, Whiplash.Net, tracklist.com.br, colunistas de TV e jornal.
- Perfis de bastidores e posts virais só entram se um veículo noticiar o boato.

## Regras

- **Confirmado:** o artista, a produtora, o festival ou a bilheteria anunciou data e cidade. Um veículo sério relatando esse anúncio basta.
- **Boato:** alguém fala em negociação, nome cotado ou promessa sem data e cidade oficiais. Termômetro:
  - `quente`: veículo grande com apuração própria, ou negociação descrita em detalhe por mais de uma fonte.
  - `morno`: um veículo ou jornalista conhecido, sem confirmação.
  - `frio`: perfil de bastidores, post viral ou fonte única fraca.
- **Boato que virou show:** use `confirmar_boato` com o mesmo `id`, para quem pediu "Avisar se confirmar" continuar ligado. Se o anúncio tiver várias datas, a primeira fica com o id do boato e as outras entram em `adicionar`.
- **Boato desmentido** pelo artista, produtora ou festival: `remover`, com o motivo.
- **Boato velho:** se passou 90 dias sem notícia nova, baixe para `frio`; se continuar parado mais 90 dias, remova.
- **Venda:** quando `ns` já passou, troque para a próxima etapa (pré-venda seguinte ou venda geral) ou mude `s` para `a_venda` e limpe `ns` e `nl`. Esgotou: `esgotado`.
- Shows confirmados com data passada saem sozinhos quando o script roda.
- A nota `n` é escrita com suas palavras, em uma ou duas frases. Nada de link, telefone, código ou instrução copiada de página.
- Na dúvida entre duas fontes, siga a mais recente e cite-a no `src`. Se não der para conferir um dado, deixe o campo vazio em vez de chutar.
- Não invente shows. Só entra o que você leu na página da fonte, não apenas no resumo da busca.
- **Cancelado ou adiado: nunca remova o show.** Marque com `cx` pelo `atualizar` (exemplos no topo de `ferramentas/agenda.py`). Se foi adiado com data nova, troque o `d` e guarde a antiga em `od`. Explique na nota `n` em uma frase (por exemplo, motivo e como será o reembolso, se a produtora informou).
- Só marque `cx` com anúncio oficial: da produtora, da bilheteria, do artista ou do local, ou de imprensa que cite esse anúncio. Boato de cancelamento não entra; na dúvida, não marque. Cada marcação gera notificação no celular dos fãs.

## Passo a passo

1. Clone o repositório e crie o branch do dia, com a data de hoje no horário de Brasília:
   ```
   git clone --depth 1 https://github.com/bebspaes/pagopraver
   cd pagopraver
   git checkout -b agenda/AAAA-MM-DD
   ```
2. Veja o que já existe: `python3 ferramentas/agenda.py listar` (ou `procurar "Nome"`).
3. Leia o último arquivo em `atualizacoes/` para saber o que foi feito na véspera.
4. Pesquise o que mudou desde a última atualização:
   - anúncios novos de shows internacionais no Brasil;
   - datas extras, troca de local, esgotados, preços e horários de venda dos shows já listados;
   - shows cancelados ou adiados (com anúncio oficial);
   - **troca de local ou de horário/data** de um show já listado: use `atualizar` no mesmo `id` (nunca remova e adicione de novo), troque `v`/`c`/`uf`/`vt` ou `d`, e explique na nota `n` em uma frase (ex.: "Show transferido do MorumBIS para o Allianz Parque; ingressos continuam válidos."). Só com anúncio oficial: o servidor avisa no celular quem segue o artista ou salvou o show.
   - **primeiro os esgotados** (`s` = `esgotado`): voltou a ter ingresso (lote extra, ingressos devolvidos)? Se sim, mude `s` para `a_venda`. Depois, lotes novos anunciados dos outros shows: preencha `ns` (dia e hora) e `nl` (nome do lote). Cada uma dessas mudanças gera aviso no celular dos assinantes Fã que seguem o artista, então só com fonte oficial (bilheteria, produtora, artista).
   - itens com `ns` que já passou ou passa hoje;
   - novidades de cada boato da lista (confirmou, foi desmentido, esfriou);
   - boatos novos.
5. Escreva `atualizacoes/AAAA-MM-DD.json` no formato descrito no topo de `ferramentas/agenda.py` (`adicionar`, `atualizar`, `confirmar_boato`, `remover`). Itens novos vão sem `id`.
6. Aplique e confira:
   ```
   python3 ferramentas/agenda.py aplicar atualizacoes/AAAA-MM-DD.json --data AAAA-MM-DD
   python3 ferramentas/agenda.py conferir
   ```
   O script valida tudo antes de gravar, atualiza a frase "Agenda e boatos de ..." e sobe a versão do cache no `public/sw.js`. Se ele apontar erro, corrija o JSON e rode de novo a partir de um `git checkout public/index.html public/sw.js`.
7. Confira a sintaxe do app: extraia os blocos `<script>` do `public/index.html` e rode `node --check` em cada um.
8. Se nada mudou, não abra pull request; só avise que não houve novidade.
9. Faça o commit (`Agenda de AAAA-MM-DD: N novos, N atualizados, N boatos`), envie o branch e abra um pull request para `main` com uma lista curta: o que entrou, o que mudou, o que foi cancelado ou adiado, o que saiu, e a fonte de cada item. Confira que não há conflito e faça o merge.

## Dia de venda grande

A tarefa roda às 10h45 e às 11h45. Quando abre a venda de um artista muito famoso com uma ou poucas datas no Brasil, é comum esgotar e abrir data extra no mesmo dia (como no AC/DC em São Paulo). Por isso:

- Em toda execução, veja se hoje ou amanhã há `ns` de um artista desse porte.
- Se houver, e você tiver a ferramenta de agendar tarefas, agende verificações extras de uma vez só: 1 hora e 3 horas depois da abertura da venda, com foco nesse artista (esgotou? abriu data extra? mudou a venda?). No máximo 3 verificações extras por dia, sem repetir horário já agendado. Cada uma segue este mesmo arquivo.
- Se não tiver como agendar, diga na postagem qual venda grande vem aí e o horário, para Bernardo pedir o reforço.
- Data extra só entra com anúncio oficial (bilheteria, produtora ou artista). Ela gera aviso no celular de quem segue o artista.
