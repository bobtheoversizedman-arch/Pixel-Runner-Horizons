# -*- coding: utf-8 -*-
import json
S = {}
def add(name, pal, art, size=16):
    rows = [r for r in art.strip("\n").split("\n") if r.strip()]
    assert len(rows) == size, (name, len(rows))
    for r in rows:
        assert len(r) == size, (name, len(r), r)
    S[name] = {"p": pal, "r": rows, "size": size}

def face(rows):
    out = []
    for r in rows:
        out.append("".join(ch * 2 for ch in r))
        out.append("".join(ch * 2 for ch in r))
    return "\n".join(out)

def add50(name, pal, sketch):
    rows = [r.strip() for r in sketch.replace(" ", "").strip("\n").split("\n") if r.strip()]
    assert len(rows) == 25 and all(len(r) == 25 for r in rows), (name, len(rows), [len(r) for r in rows][:4])
    add(name, pal, face(rows), 50)
