# Pago Pra Ver na Google Play

Material da página da loja:

| Arquivo | Onde vai no Play Console |
|---|---|
| icone-512.png | Ícone do app (512x512) |
| banner-1024x500.png | Gráfico de recursos (1024x500) |
| captura-1 a captura-5 | Capturas de tela do telefone |
| textos-da-loja.txt | Nome, descrição curta e descrição completa |

## Como o app funciona

O app da loja é o próprio site aberto em tela cheia (TWA, feito no pwabuilder.com).

- Nome do pacote: `br.com.pagopravershows.twa`
- URL inicial: `/?app=play`

Na versão da loja não aparece a compra do plano Fã, porque a Google Play não permite assinar por fora dentro do app. Quem já é Fã entra com o e-mail e o código de assinante. No site, nada muda.

## Ligar o app ao site

O endereço `/.well-known/assetlinks.json` é gerado pelo servidor (src/worker.js). Para preencher:

1. No Play Console, abra **Testar e lançar → Configuração → Integridade do app → Assinatura de apps** e copie o **Certificado SHA-256** da chave de assinatura do app.
2. Na Cloudflare, abra **Workers → pagopraver → Configurações → Variáveis**. Crie a variável `TWA_SHA256`, do tipo **Secreto** (assim ela não some a cada publicação), e cole o certificado. Esse certificado não é senha: é público e pode ser copiado sem medo. Se houver mais de um certificado, separe por vírgula.
3. Se o nome do pacote não for o padrão, crie também a variável `TWA_PACKAGE`.

Enquanto a variável estiver vazia, o app abre com uma barrinha do navegador no topo.
