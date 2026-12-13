"""Make a portable copy. Usage: python build.py [output.html]"""
import base64
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def read(name):
    return (ROOT / name).read_text(encoding="utf-8")


def inline_asset(match):
    name, ext = match.group(0), match.group(1)
    mime = {"webp": "image/webp", "woff2": "font/woff2"}[ext]
    data = base64.b64encode((ROOT / name).read_bytes()).decode()
    return f"data:{mime};base64,{data}"


def build(output):
    if output.resolve() == ROOT / "index.html":
        raise ValueError("Choose a different path from the source index.html")
    page = read("index.html")
    page = re.sub(r'<link rel="stylesheet" href="style\.css(?:\?[^"]*)?"\s*/?>',
                  lambda _: "<style>\n" + read("style.css") + "\n</style>", page)
    page = re.sub(r'<script src="([^"?]+)(?:\?[^"]*)?"></script>',
                  lambda m: "<script>\n" + read(m.group(1)) + "\n</script>", page)
    page = re.sub(r'(?<![\w/.-])(?:fonts|images)/[\w-]+\.(woff2|webp)', inline_asset, page)
    page = page.replace("</head>", "<!--\n" + read("fonts/OFL.txt") + "\n-->\n</head>")
    output.write_text(page, encoding="utf-8")


if __name__ == "__main__":
    build(Path(sys.argv[1] if len(sys.argv) > 1 else "Legacy-House.html"))
