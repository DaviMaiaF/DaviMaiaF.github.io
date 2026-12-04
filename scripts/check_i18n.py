#!/usr/bin/env python3
"""Confere se nenhum texto do site ficou sem tradução.

Uso (na raiz do projeto):  python3 scripts/check_i18n.py

Verifica:
- toda chave data-i18n / data-i18n-attr do index.html existe em pt e en no data/i18n.json;
- o texto em português do HTML é igual ao "pt" do JSON (evita os dois divergirem);
- elementos com data-i18n não têm filhos (o texto é trocado por inteiro);
- toda chave usada pelo JavaScript (t("...")) existe em pt e en;
- os marcadores {nome} são os mesmos em pt e en;
- em data/projects.json, todo campo {pt: ...} tem "en", e resumos/destaques/equipe são traduzidos.

Sai com código 1 se encontrar erro. Só usa a biblioteca padrão do Python.
"""
import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"}

errors: list[str] = []
warnings: list[str] = []


def squash(text: str) -> str:
    return " ".join(text.split())


class Collector(HTMLParser):
    """Guarda as chaves usadas no HTML, o texto e se o elemento tem filhos."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack: list[dict] = []
        self.text_keys: list[dict] = []
        self.attr_keys: list[tuple[str, str, str | None]] = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if self.stack and self.stack[-1].get("key"):
            self.stack[-1]["has_children"] = True
        for pair in (attrs.get("data-i18n-attr") or "").split(";"):
            if ":" in pair:
                attr, key = (part.strip() for part in pair.split(":", 1))
                self.attr_keys.append((key, attr, attrs.get(attr)))
        if tag in VOID:
            return
        entry = {"tag": tag, "key": attrs.get("data-i18n"), "text": "", "has_children": False}
        self.stack.append(entry)

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)

    def handle_endtag(self, tag):
        if tag in VOID:
            return
        while self.stack:
            entry = self.stack.pop()
            if entry["key"]:
                self.text_keys.append(entry)
            if entry["tag"] == tag:
                break

    def handle_data(self, data):
        for entry in self.stack:
            entry["text"] += data


def main() -> int:
    strings = json.loads((ROOT / "data/i18n.json").read_text(encoding="utf-8"))
    pt, en = strings.get("pt", {}), strings.get("en", {})
    used: set[str] = set()

    def need(key: str, where: str):
        used.add(key)
        for lang, table in (("pt", pt), ("en", en)):
            value = table.get(key)
            if not isinstance(value, str) or not value.strip():
                errors.append(f"{where}: chave '{key}' sem texto em {lang}")

    # ---- HTML
    collector = Collector()
    collector.feed((ROOT / "index.html").read_text(encoding="utf-8"))
    for entry in collector.text_keys:
        key = entry["key"]
        need(key, "index.html")
        if entry["has_children"]:
            errors.append(f"index.html: '{key}' está num elemento com filhos (o texto deles seria apagado)")
        if key in pt and squash(entry["text"]) != squash(pt[key]):
            errors.append(f"index.html: texto de '{key}' difere do pt do JSON:\n"
                          f"    HTML: {squash(entry['text'])!r}\n    JSON: {squash(pt[key])!r}")
    for key, attr, value in collector.attr_keys:
        need(key, f"index.html [{attr}]")
        if key in pt and value is not None and squash(value) != squash(pt[key]):
            errors.append(f"index.html: atributo {attr} de '{key}' difere do pt do JSON")

    # ---- JavaScript
    for path in sorted((ROOT / "js").glob("*.js")):
        source = path.read_text(encoding="utf-8")
        # Ignora linhas de comentário (exemplos de uso não são chaves).
        source = "\n".join(line for line in source.splitlines() if not line.lstrip().startswith("//"))
        for key in re.findall(r'\bt\(\s*"([\w.]+)"', source):
            need(key, path.name)
        for a, b in re.findall(r'\bt\(\s*[\w.]+\s*\?\s*"([\w.]+)"\s*:\s*"([\w.]+)"', source):
            need(a, path.name)
            need(b, path.name)
        if path.name == "terminal.js":
            block = source[source.index("const commands = {"):source.index("const commandAliases")]
            for name in re.findall(r"^    (\w+): \{$", block, flags=re.M):
                need(f"term.about.{name}", path.name)

    # ---- marcadores {nome}
    for key in pt.keys() & en.keys():
        if set(re.findall(r"\{(\w+)\}", pt[key])) != set(re.findall(r"\{(\w+)\}", en[key])):
            errors.append(f"i18n.json: marcadores diferentes em pt e en na chave '{key}'")
    for key in pt.keys() ^ en.keys():
        errors.append(f"i18n.json: chave '{key}' existe só em um idioma")

    # ---- projects.json
    projects = json.loads((ROOT / "data/projects.json").read_text(encoding="utf-8"))

    def walk(value, where):
        if isinstance(value, dict):
            if "pt" in value and not (isinstance(value.get("en"), str) and value["en"].strip()):
                errors.append(f"projects.json: {where} sem 'en'")
            for k, v in value.items():
                walk(v, f"{where}.{k}")
        elif isinstance(value, list):
            for i, v in enumerate(value):
                walk(v, f"{where}[{i}]")

    walk(projects, "projects")
    for group in ("featured", "others"):
        for project in projects[group]:
            label = f"{group}/{project['folder']}"
            fields = ["summary"] + (["highlights", "team"] if group == "featured" else [])
            for field in fields:
                value = project.get(field)
                items = value if isinstance(value, list) else [value]
                for item in items:
                    if item is not None and not isinstance(item, dict):
                        errors.append(f"projects.json: {label}.{field} sem tradução: {item!r}")

    for key in sorted(pt.keys() - used):
        warnings.append(f"chave sem uso: {key}")

    for warning in warnings:
        print(f"aviso: {warning}")
    for error in errors:
        print(f"ERRO: {error}")
    print(f"{len(used)} chaves usadas, {len(errors)} erro(s), {len(warnings)} aviso(s).")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
