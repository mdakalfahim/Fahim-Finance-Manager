import pathlib
import re
import subprocess
import sys

html = pathlib.Path("Index.html").read_text(encoding="utf-8")
scripts = re.findall(r"<script(?:\\s[^>]*)?>(.*?)</script>", html, flags=re.I | re.S)
if not scripts:
    print("No inline JavaScript found in Index.html", file=sys.stderr)
    sys.exit(1)
source = "\\n".join(scripts)
result = subprocess.run(["node", "--check"], input=source, text=True, capture_output=True)
if result.returncode:
    print(result.stdout)
    print(result.stderr, file=sys.stderr)
    sys.exit(result.returncode)
print(f"JavaScript syntax OK ({len(scripts)} script block(s))")
