"""After changing src/home.js: python3 tools/home.py puts it into the existing public/index.html (no need for the original Claude page)."""
import pathlib
p = pathlib.Path("public/index.html"); s = p.read_text(encoding="utf-8")
BOOT, START = "/* ============ boot ============ */", "/* ============ simple home"
assert s.count(BOOT) == 1
i = s.find(START); b = s.index(BOOT)
p.write_text(s[:i if i >= 0 else b] + pathlib.Path("src/home.js").read_text(encoding="utf-8") + s[b:], encoding="utf-8")
