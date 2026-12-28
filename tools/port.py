"""Turn the FluentMind page that ran inside Claude into the standalone page.
Usage: python3 tools/port.py <claude-page.html>  ->  public/index.html
The app code is kept as it is; shim.js gives it the same building blocks (AI, voice, mic, saving) from our own server."""
import re, sys, pathlib
src = pathlib.Path(sys.argv[1]).read_text(encoding="utf-8")
first, rest = src.split("\n", 1)
style = re.search(r"<style>.*?</style>", first).group(0)
head = ('<!doctype html><html lang="en"><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
        '<meta name="theme-color" content="#D0263A"><meta name="apple-mobile-web-app-capable" content="yes">'
        '<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="default">'
        '<meta name="apple-mobile-web-app-title" content="FluentMind"><link rel="manifest" href="manifest.webmanifest">'
        '<link rel="apple-touch-icon" href="icon-180.png"><link rel="icon" href="icon-192.png">'
        '<script src="shim.js?v=2"></script>' + style + '</head><body>')
rest = re.sub(r'<meta name="claude:search"[^>]*>', '', rest)
# words the app shows that only made sense inside Claude
for a, b in [('provider: "Claude voice (claude.ai)"', 'provider: "Natural voice (FluentMind server)"'),
             ('gen: "made by Claude"', 'gen: "made on the FluentMind server"'),
             ("Claude wasn't allowed for this page. Allow it from the page's Permissions menu to get AI feedback.", "Your app code wasn't accepted. Close FluentMind and open it again."),
             ("Claude is busy or your usage limit was reached. Wait a moment and try again.", "The free AI limit is used up for the moment. Wait a minute and try again."),
             ('return this.engine === "claude" ? "Claude voice"', 'return this.engine === "claude" ? "Natural voice (server)"')]:
    if a in rest: rest = rest.replace(a, b)
    else: print("note: not found:", a[:50])
out = head + "\n" + rest
out = re.sub(r"(\s*</body></html>)+\s*$", "\n</body></html>\n", out)
pathlib.Path("public/index.html").write_text(out, encoding="utf-8")
print("public/index.html", len(out), "bytes")
