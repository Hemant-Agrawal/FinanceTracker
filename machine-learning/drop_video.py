"""Takes FFmpeg out of OpenCV while the image is built.

OpenCV brings this large library for videos, and its weaknesses with it. Only pictures are read here. OpenCV does not
start without the files, so each is replaced by one with the same names and no code behind them.
"""

import re
import subprocess
import sys
from collections import defaultdict
from pathlib import Path

VIDEO = ("libavcodec", "libavformat", "libavutil", "libswscale")
# Only FFmpeg itself needs these.
UNUSED = ("libswresample", "libvpx")

root = Path(sys.argv[1])
folder = root / "opencv_python_headless.libs"
module = next((root / "cv2").glob("cv2*.so"))


def run(*command: str) -> str:
    return subprocess.run(command, check=True, capture_output=True, text=True).stdout


wanted = defaultdict(set)
for line in run("readelf", "--wide", "--dyn-syms", str(module)).splitlines():
    found = re.search(r" UND (\w+)@+(LIB(?:AV|SW)\w+?_\d+)\b", line)
    if found:
        wanted[found[2]].add(found[1])

for name in VIDEO:
    file = next(folder.glob(f"{name}-*"))
    versions = {version: names for version, names in wanted.items() if version.startswith(f"{name.upper()}_")}
    if not versions:
        raise SystemExit(f"OpenCV has changed: it no longer uses {name}")
    code = "".join(f"void {item}(void) {{ __builtin_trap(); }}\n" for names in versions.values() for item in names)
    script = "".join(f"{version} {{ global: {'; '.join(names)}; }};\n" for version, names in versions.items())
    Path("/tmp/empty.c").write_text(code)
    Path("/tmp/empty.map").write_text(script)
    file.unlink()
    run(
        *("gcc", "-shared", "-fPIC", "-nostdlib", "-fno-builtin", "-w", "-o", str(file), "/tmp/empty.c"),
        *(f"-Wl,-soname,{file.name}", "-Wl,--version-script,/tmp/empty.map"),
    )
for name in UNUSED:
    for file in folder.glob(f"{name}-*"):
        file.unlink()
print(f"Replaced {len(VIDEO)} video libraries")
