"""Pack the Arabic/Latin WordPiece subset of the pinned Apache-2.0 static model."""
import argparse
import json
from pathlib import Path
import re
import struct
import numpy as np

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("model_directory", type=Path, help="directory with tokenizer.json and model.safetensors")
parser.add_argument("output", type=Path)
args = parser.parse_args()
source = args.model_directory / "model.safetensors"
with source.open("rb") as stream:
    length, = struct.unpack("<Q", stream.read(8))
    tensor = json.loads(stream.read(length))["embedding.weight"]
assert tensor["dtype"] == "F32"
weights = np.memmap(source, dtype="<f4", mode="r", offset=8+length+tensor["data_offsets"][0], shape=tuple(tensor["shape"]))
vocab = json.loads((args.model_directory/"tokenizer.json").read_text(encoding="utf8"))["model"]["vocab"]
words = sorted(w for w in vocab if re.fullmatch(r"(?:##)?[a-z0-9\u0621-\u064a]+",w))
width = 96
rows = weights[[vocab[w] for w in words],:width]
scales = np.maximum(abs(rows).max(axis=1)/127,1e-12).astype("<f4")
quantized = np.rint(rows/scales[:,None]).clip(-127,127).astype("i1")
header = json.dumps(words,ensure_ascii=False,separators=(",",":")).encode()
with args.output.open("wb") as stream:
    stream.write(struct.pack("<4sIII",b"ATM1",width,len(words),len(header)))
    stream.write(header)
    stream.write(b"\0"*(-len(header)%4))
    stream.write(scales.tobytes())
    stream.write(quantized.tobytes())
print(len(words), "tokens;", width, "dimensions;", args.output.stat().st_size, "bytes")

