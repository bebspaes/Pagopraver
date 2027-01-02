#!/usr/bin/env python3
"""Ferramenta da agenda do Pago Pra Ver.

Os shows e boatos ficam na linha `const DATA = [...]` do public/index.html.
Este script lê essa lista, aplica as mudanças do dia descritas num arquivo
JSON, confere tudo e grava de volta no mesmo formato.

Uso (na raiz do repositório):
  python3 ferramentas/agenda.py listar                  # resumo de todos os itens
  python3 ferramentas/agenda.py procurar "Rihanna"     # itens cujo artista/evento contém o texto
  python3 ferramentas/agenda.py conferir                # só valida o index.html atual
  python3 ferramentas/agenda.py aplicar mudancas.json   # aplica as mudanças do dia
  python3 ferramentas/agenda.py aplicar mudancas.json --data 2026-12-14

Formato de mudancas.json (todas as listas são opcionais):
{
  "adicionar": [ {item completo sem "id"} ],
  "atualizar": [ {"id": 90, "campo": "novo valor", ...} ],
  "confirmar_boato": [ {"id": 94, "d": "2027-09-10", "s": "a_venda", ...} ],
  "remover": [ {"id": 83, "motivo": "texto curto"} ]
}

Regras que o script garante:
- Um "id" nunca é reaproveitado; itens novos recebem o maior id + 1.
- "confirmar_boato" mantém o mesmo id (quem pediu "Avisar se confirmar"
  continua ligado ao show), muda "st" para "confirmado" e tira o termômetro "t".
- Shows confirmados com data anterior ao dia da atualização são retirados.
- A frase "Agenda e boatos de ..." do app passa a mostrar o dia da atualização.
- A versão do cache em public/sw.js sobe um número, para os celulares baixarem a agenda nova.

Cancelado ou adiado (nunca remova o show nesses casos):
  {"atualizar": [{"id": 9, "cx": "cancelado", "n": "Cancelado pela produtora em 16/12."}]}
  {"atualizar": [{"id": 9, "cx": "adiado", "od": "2027-01-22", "d": "2027-05-10"}]}   # nova data
  {"atualizar": [{"id": 9, "cx": "adiado"}]}                                          # sem nova data ainda
  Para desfazer um engano: {"atualizar": [{"id": 9, "cx": null, "od": null}]}
  O servidor avisa no celular quem segue o artista ou salvou o show.
"""
import datetime as dt
import json
import pathlib
import re
import sys

RAIZ = pathlib.Path(__file__).resolve().parent.parent
INDEX = RAIZ / "public" / "index.html"
SW = RAIZ / "public" / "sw.js"
PREFIXO = "const DATA = "

CAMPOS = ["id", "a", "e", "g", "st", "d", "dl", "c", "uf", "v", "vt", "p", "s", "ns", "nl", "tp", "n", "src"]
SITUACAO = {"confirmado", "boato"}
VENDA = {"a_venda", "em_breve", "esgotado", "sem_venda", "desconhecido"}
LOCAL = {"estadio", "arena", "casa_de_show", "festival", "outro"}
TERMOMETRO = {"quente", "morno", "frio"}
OPCIONAIS = {"t", "u", "cx", "od", "h", "hp", "sg"}
# Subgêneros (campo sg), obrigatórios só para shows de Rock, Metal e Indie, que no app formam o grupo Rock
SUBGENEROS = ["Clássico e hard rock", "Progressivo", "Heavy metal", "Thrash e extremo", "Metalcore e nu metal", "Punk e hardcore", "Alternativo", "Grunge", "Stoner e psicodelia", "Indie", "Pós-punk e gótico"]
CANCEL = {"cancelado", "adiado"}
GENEROS = {"Rock", "Metal", "Pop", "Latino", "Eletrônica", "Hip hop", "R&B/Soul", "Indie", "Folk", "K-pop", "Clássico", "Jazz/World", "Reggae", "Variados"}
MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto",
         "setembro", "outubro", "novembro", "dezembro"]


def ler():
    texto = INDEX.read_text(encoding="utf-8")
    linhas = texto.split("\n")
    idx = [i for i, l in enumerate(linhas) if l.startswith(PREFIXO)]
    if len(idx) != 1:
        sys.exit("Não achei exatamente uma linha 'const DATA = ' no index.html.")
    corpo = linhas[idx[0]][len(PREFIXO):]
    if not corpo.endswith(";"):
        sys.exit("A linha do DATA não termina com ';'.")
    return linhas, idx[0], json.loads(corpo[:-1])


def validar(itens):
    erros = []
    vistos = set()
    for x in itens:
        rot = f"id {x.get('id')} ({x.get('a', '?')})"
        if x.get("id") in vistos:
            erros.append(f"{rot}: id repetido")
        vistos.add(x.get("id"))
        faltam = [c for c in CAMPOS if c not in x]
        if faltam:
            erros.append(f"{rot}: faltam campos {faltam}")
            continue
        extras = set(x) - set(CAMPOS) - OPCIONAIS
        if extras:
            erros.append(f"{rot}: campos desconhecidos {sorted(extras)}")
        if not isinstance(x["id"], int):
            erros.append(f"{rot}: id precisa ser número inteiro")
        if not x["a"].strip():
            erros.append(f"{rot}: artista vazio")
        if x["st"] not in SITUACAO:
            erros.append(f"{rot}: st inválido '{x['st']}'")
        if x["s"] not in VENDA:
            erros.append(f"{rot}: s inválido '{x['s']}'")
        if x["vt"] not in LOCAL:
            erros.append(f"{rot}: vt inválido '{x['vt']}'")
        if x["g"] not in GENEROS:
            erros.append(f"{rot}: gênero '{x['g']}' fora da lista {sorted(GENEROS)}")
        if x["d"] and not re.fullmatch(r"\d{4}-\d{2}-\d{2}", x["d"]):
            erros.append(f"{rot}: d precisa ser AAAA-MM-DD")
        if x["d"]:
            try:
                dt.date.fromisoformat(x["d"])
            except ValueError:
                erros.append(f"{rot}: data inexistente {x['d']}")
        if x["ns"] and not re.fullmatch(r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}", x["ns"]):
            erros.append(f"{rot}: ns precisa ser AAAA-MM-DDTHH:MM (horário de Brasília)")
        if x["uf"] and not re.fullmatch(r"[A-Z]{2}", x["uf"]):
            erros.append(f"{rot}: uf precisa ter 2 letras maiúsculas")
        if x["st"] == "confirmado":
            if not x["d"]:
                erros.append(f"{rot}: show confirmado precisa de data")
            if "t" in x:
                erros.append(f"{rot}: show confirmado não leva termômetro 't'")
            if not x["c"]:
                erros.append(f"{rot}: show confirmado precisa de cidade")
        else:
            if x.get("t") not in TERMOMETRO:
                erros.append(f"{rot}: boato precisa de t = quente, morno ou frio")
            if not x["dl"]:
                erros.append(f"{rot}: boato precisa de dl (texto da data prevista)")
        if x["g"] in ("Rock", "Metal", "Indie") and x.get("sg") not in SUBGENEROS:
            erros.append(f"{rot}: shows de {x['g']} precisam de sg, um destes: {SUBGENEROS}")
        if "sg" in x and x["g"] not in ("Rock", "Metal", "Indie"):
            erros.append(f"{rot}: sg só vale para Rock, Metal e Indie")
        if "u" in x and not re.fullmatch(r"https://[^\s<>\"']+", str(x["u"])):
            erros.append(f"{rot}: u precisa ser um link https da página oficial de venda")
        for k in ("h", "hp"):
            if k in x and not re.fullmatch(r"([01]\d|2[0-3]):[0-5]\d", str(x[k])):
                erros.append(f"{rot}: {k} precisa ser um horário HH:MM (ex.: 21:30)")
        if "cx" in x:
            if x["cx"] not in CANCEL:
                erros.append(f"{rot}: cx precisa ser 'cancelado' ou 'adiado'")
            if x["st"] != "confirmado":
                erros.append(f"{rot}: só show confirmado pode ser cancelado ou adiado")
        if "od" in x:
            if x.get("cx") != "adiado" or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", str(x["od"])):
                erros.append(f"{rot}: od (data antiga, AAAA-MM-DD) só vale em show com cx 'adiado'")
        if x["s"] == "em_breve" and x["ns"] and not x["tp"]:
            erros.append(f"{rot}: venda com contagem regressiva precisa de bilheteria (tp)")
        if not x["src"]:
            erros.append(f"{rot}: falta a fonte (src)")
        for c in ("n", "a", "e", "src", "p", "dl", "nl", "v", "tp"):
            if re.search(r"https?://|<|>", str(x[c])):
                erros.append(f"{rot}: campo {c} não pode ter link nem < >")
    return erros


def ordenar(itens):
    conf = sorted([x for x in itens if x["st"] == "confirmado"], key=lambda x: (x["d"], x["id"]))
    boatos = [x for x in itens if x["st"] == "boato"]
    return conf + boatos


def novo_item(base, proximo_id):
    x = {c: "" for c in CAMPOS}
    x.update(base)
    x["id"] = proximo_id
    if x.get("st") == "confirmado":
        x.pop("t", None)
    return {k: x[k] for k in CAMPOS + [o for o in ("t", "u", "cx", "od", "h", "hp", "sg") if o in x]}


def aplicar(caminho, hoje):
    mud = json.loads(pathlib.Path(caminho).read_text(encoding="utf-8"))
    linhas, i, itens = ler()
    por_id = {x["id"]: x for x in itens}
    prox = max(por_id) + 1
    log = []

    for r in mud.get("remover", []):
        if r["id"] not in por_id:
            sys.exit(f"remover: id {r['id']} não existe")
        x = por_id.pop(r["id"])
        log.append(f"- removido {x['id']} {x['a']} ({r.get('motivo', 'sem motivo')})")

    for u in mud.get("atualizar", []):
        if u["id"] not in por_id:
            sys.exit(f"atualizar: id {u['id']} não existe")
        x = por_id[u["id"]]
        for k, v in u.items():
            if k == "id":
                continue
            if k in OPCIONAIS and v is None:
                x.pop(k, None)
            else:
                x[k] = v
        log.append(f"~ atualizado {x['id']} {x['a']}: {', '.join(k for k in u if k != 'id')}")

    for u in mud.get("confirmar_boato", []):
        x = por_id.get(u["id"])
        if not x or x["st"] != "boato":
            sys.exit(f"confirmar_boato: id {u['id']} não é um boato")
        x.update({k: v for k, v in u.items() if k != "id"})
        x["st"] = "confirmado"
        x.pop("t", None)
        if x["dl"].endswith(")"):
            x["dl"] = ""
        log.append(f"* boato confirmado {x['id']} {x['a']} em {x['d']}")

    for a in mud.get("adicionar", []):
        if "id" in a:
            sys.exit("adicionar: não informe id, o script escolhe")
        x = novo_item(a, prox)
        por_id[prox] = x
        prox += 1
        log.append(f"+ novo {x['id']} {x['st']} {x['a']} {x['d'] or x['dl']} {x['c']}")

    for x in list(por_id.values()):
        if x["st"] == "confirmado" and x["d"] and x["d"] < hoje.isoformat():
            por_id.pop(x["id"])
            log.append(f"- passado {x['id']} {x['a']} {x['d']}")

    novos = ordenar(list(por_id.values()))
    erros = validar(novos)
    if erros:
        print("Nada foi gravado. Corrija:", *erros, sep="\n  ")
        sys.exit(1)

    linhas[i] = PREFIXO + json.dumps(novos, ensure_ascii=False, separators=(",", ":")) + ";"
    texto = "\n".join(linhas)
    frase = f"Agenda e boatos de {hoje.day} de {MESES[hoje.month - 1]} de {hoje.year}."
    texto, n = re.subn(r"Agenda e boatos de \d{1,2} de [a-zç]+ de \d{4}\.", frase, texto)
    if n != 1:
        sys.exit("Não achei a frase 'Agenda e boatos de ...' no index.html.")
    INDEX.write_text(texto, encoding="utf-8")

    sw = SW.read_text(encoding="utf-8")
    m = re.search(r'const CACHE = "ppv-v(\d+)";', sw)
    if not m:
        sys.exit("Não achei a versão do cache no sw.js.")
    SW.write_text(sw.replace(m.group(0), f'const CACHE = "ppv-v{int(m.group(1)) + 1}";'), encoding="utf-8")

    print(*log, sep="\n")
    print(f"\nOK: {len(novos)} itens ({sum(x['st'] == 'confirmado' for x in novos)} shows, "
          f"{sum(x['st'] == 'boato' for x in novos)} boatos). Cache ppv-v{int(m.group(1)) + 1}.")


def resumo(x):
    t = f" [{x['t']}]" if "t" in x else ""
    return (f"{x['id']:>4} {x['st'][:4]}{t} {x['a']} | {x['e']} | {x['d'] or x['dl']} | "
            f"{x['c']}/{x['uf']} {x['v']} | {x['s']} {x['ns']} {x['tp']} | {x['src']}")


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    cmd = sys.argv[1]
    if cmd == "listar":
        print(*(resumo(x) for x in ler()[2]), sep="\n")
    elif cmd == "procurar":
        q = sys.argv[2].lower()
        print(*(resumo(x) for x in ler()[2] if q in (x["a"] + " " + x["e"]).lower()), sep="\n")
    elif cmd == "conferir":
        erros = validar(ler()[2])
        print("OK" if not erros else "\n".join(erros))
        sys.exit(1 if erros else 0)
    elif cmd == "aplicar":
        hoje = dt.date.today()
        if "--data" in sys.argv:
            hoje = dt.date.fromisoformat(sys.argv[sys.argv.index("--data") + 1])
        aplicar(sys.argv[2], hoje)
    else:
        sys.exit(__doc__)


if __name__ == "__main__":
    main()
