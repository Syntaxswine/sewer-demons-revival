"""Capture the authorized art references from immutable Git objects, never a donor tree.

Run from the project root with Python 3.12+. No third-party packages required.
This is an art reading index, not a Twee parser or gameplay conversion.
"""
from pathlib import Path
import hashlib
import json
import re
import subprocess

ROOT = Path(__file__).resolve().parents[2]
COMMIT = "0f3451fc69956d68219d75f6c40928527c88e0ae"
URL = "https://github.com/Syntaxswine/sewer-demons"
DEST = ROOT / "art-source/reference/twine"


def git(*args):
    return subprocess.check_output(["git", "-C", str(ROOT), *args])


def capture():
    tree_paths = git("ls-tree", "-r", "--name-only", COMMIT).decode().splitlines()
    selected = [p for p in tree_paths if p.startswith("src/") and p.endswith(".twee")]
    selected += ["README.md", "docs/MAP-ARCHITECTURE.md",
                 "docs/DIRECTION-HELLMOUTH-ARRIVALS-WORK.md", "docs/GAME-SPEC.md",
                 "img/room/hellmouth.png"]
    selected += [p for p in tree_paths if re.search(r"(^|/)(licen[cs]e|notice|copying)(\.|$)", p, re.I)]
    ledger = []
    index = []
    for path in sorted(set(selected)):
        content = git("show", f"{COMMIT}:{path}")
        target = DEST / path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(content)
        blob = git("rev-parse", f"{COMMIT}:{path}").decode().strip()
        ledger.append({"path": path, "gitBlob": blob, "sha256": hashlib.sha256(content).hexdigest(),
                       "bytes": len(content), "url": f"{URL}/blob/{COMMIT}/{path}"})
        if re.match(r"src/layer[1-9]-.*\.twee$", path):
            text = content.decode("utf-8-sig")
            level = "L" + re.search(r"layer(\d)", path)[1]
            headers = list(re.finditer(r"^:: ([^\n\r]+)", text, re.M))
            for number, header in enumerate(headers):
                end = headers[number + 1].start() if number + 1 < len(headers) else len(text)
                block = text[header.end():end]
                title = header[1].split("[")[0].strip()
                tags = re.search(r"\[([^]]*)\]", header[1])
                # Only a reading aid: actual authority remains the preserved full passage.
                plain = re.sub(r"/\*.*?\*/", "", block, flags=re.S)
                plain = re.sub(r"<<.*?>>", "", plain, flags=re.S)
                plain = re.sub(r"<[^>]+>", "", plain)
                plain = re.sub(r"\s+", " ", plain).strip()
                line = text[:header.start()].count("\n") + 1
                index.append({"levelId": level, "passageId": title, "tags": tags[1].split() if tags else [],
                              "sourcePath": path, "line": line,
                              "url": f"{URL}/blob/{COMMIT}/{path}#L{line}",
                              "opening": plain[:850],
                              "literalGotoTargets": sorted(set(re.findall(r'<<goto\s+"([^"]+)"', block)))})
    document = {"schemaVersion": 1, "repository": URL, "commit": COMMIT,
                "tree": git("rev-parse", f"{COMMIT}^{{tree}}").decode().strip(),
                "method": "git show COMMIT:path, captured as bytes",
                "licenseObservation": "No LICENSE, NOTICE or COPYING path exists in the selected original tree. No license inferred; private review references only.",
                "files": ledger}
    DEST.mkdir(parents=True, exist_ok=True)
    (DEST / "provenance.json").write_text(json.dumps(document, indent=2) + "\n", encoding="utf-8")
    (ROOT / "art-source/reference/passage-reading-index.json").write_text(json.dumps(index, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"commit": COMMIT, "files": len(ledger), "layerPassages": len(index)}))


if __name__ == "__main__":
    capture()
