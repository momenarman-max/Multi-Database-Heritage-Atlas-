"""Check the downloadable site against the tracked release files. Run with --update to rebuild."""
import argparse
import subprocess
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

SITE = Path(__file__).resolve().parents[2] / "hosted-site"
ARCHIVE = SITE / "hosted-site-source.zip"


def release_files():
    # Do not include local .env files, generated builds, reports or the archive itself.
    paths = subprocess.check_output([
        "git", "ls-files", "-z", "--", ".gitignore", ".openai/hosting.json",
        "assets", "bonus", "drizzle", "vendor", "build.mjs", "catalog.json",
        "demo-proxy.mjs", "handler.mjs", "package.json", "pnpm-lock.yaml",
    ], cwd=SITE).decode().split("\0")
    for name in filter(None, paths):
        data = (SITE / name).read_bytes()
        if name.startswith("vendor/"):
            data = data.replace(b"\r\n", b"\n")
        yield name, data


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--update", action="store_true")
    args = parser.parse_args()
    files = dict(release_files())
    if not {"assets/index.html", "handler.mjs", "catalog.json"} <= files.keys():
        raise SystemExit("Run this from a Git checkout of the Atlas project.")
    local = SITE.parent / "project" / "web"
    for name, data in files.items():
        if not name.startswith("assets/"):
            continue
        path = local / Path(name).name
        local_data = path.read_bytes()
        # Windows may retain CRLF after a branch changes .gitattributes.
        # Compare text content here. The ZIP comparison below is byte-for-byte.
        if path.suffix in {".txt", ".css", ".js", ".html"}:
            local_data = local_data.replace(b"\r\n", b"\n")
            data = data.replace(b"\r\n", b"\n")
        if local_data != data:
            raise SystemExit(f"Local and hosted assets differ: {name}")
    if args.update:
        with ZipFile(ARCHIVE, "w") as archive:
            for name, data in sorted(files.items()):
                # Fixed metadata keeps the same inputs reproducible across runs.
                info = ZipInfo(name)
                info.create_system = 3
                info.external_attr = 0o100644 << 16
                archive.writestr(info, data, compress_type=ZIP_DEFLATED)
    with ZipFile(ARCHIVE) as archive:
        names = archive.namelist()
        if len(names) != len(set(names)):
            raise SystemExit("Duplicate paths in the hosted archive.")
        changed = set(names) ^ files.keys()
        changed.update(name for name in files.keys() & set(names) if archive.read(name) != files[name])
    if changed:
        raise SystemExit("Hosted archive out of date: " + ", ".join(sorted(changed)))
    print(f"Verified all {len(files)} hosted release files.")


if __name__ == "__main__":
    main()
