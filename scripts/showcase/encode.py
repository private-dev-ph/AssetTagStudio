"""Encode the browser's lossless frames with reading pauses and a looping APNG."""
import argparse
import json
import os
from pathlib import Path
import subprocess

from PIL import Image

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("frames", type=Path)
parser.add_argument("output", type=Path)
parser.add_argument("--video", action="store_true")
args = parser.parse_args()
timeline = json.loads((args.frames / "frames.json").read_text(encoding="utf-8"))
images, delays = [], []
for item in timeline:
    with Image.open(args.frames / item["filename"]) as source:
        images.append(source.convert("RGB"))
    delays.append(item["hold"])
if any(img.size != images[0].size for img in images):
    raise ValueError("The browser viewport changed during the recording.")
candidate = args.frames / "encoded.apng"
images[0].save(candidate, format="PNG", save_all=True, append_images=images[1:],
               duration=delays, loop=0, disposal=0, blend=0, compress_level=7)
with Image.open(candidate) as result:
    if not result.is_animated or result.n_frames < 3:
        raise ValueError("Expected a multi-frame APNG.")
    duration = 0
    for i in range(result.n_frames):
        result.seek(i)
        result.load()
        duration += result.info["duration"]
    if abs(duration - sum(delays)) > 2:
        raise ValueError("Frame timing changed during encoding.")
    print(f"{args.output.name}: {result.n_frames} frames, {duration / 1000:.2f}s, {result.size}")
if args.video:
    movie = args.frames / "encoded.mp4"
    # The repeated final image lets the concat demuxer honor the last reading pause.
    playlist = args.frames / "frames.ffconcat"
    entries = ["ffconcat version 1.0"]
    for item in timeline:
        entries.extend([f"file '{item['filename']}'", f"duration {item['hold'] / 1000:.3f}"])
    entries.append(f"file '{timeline[-1]['filename']}'")
    playlist.write_text("\n".join(entries) + "\n", encoding="ascii")
    subprocess.run([os.environ.get("FFMPEG", "ffmpeg"), "-hide_banner", "-loglevel", "error", "-y",
                    "-f", "concat", "-i", playlist.name, "-vf", "fps=20", "-t", f"{duration / 1000:.3f}",
                    "-c:v", "libx264", "-threads", "2", "-crf", "18", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
                    movie.name], cwd=args.frames, check=True)
    movie.replace(args.output.with_suffix(".mp4"))
    # Use the inventory view as the still alternative for reduced-motion readers.
    keyframes = [image for image, item in zip(images, timeline) if item["keyframe"]]
    keyframes[1].save(args.output.with_name(args.output.stem + "-poster.png"))
candidate.replace(args.output)
