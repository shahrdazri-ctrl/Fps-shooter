# Reference accounting

[Coverage](coverage.csv) separates source frames, research samples, overview images and larger detail or region inspections. [Events](events.csv) is the numeric ledger. [Review](review.csv) follows the sequential sheets. Only original numeric data and observations are checked in. Frame indexes are zero-based and intervals are inclusive. Overlap is counted once per source. Detail counts can overlap overview counts. A small crop can verify a HUD digit without verifying the full pose.

## V1 to V5

The original 640 × 360 H.264 streams and audio were available locally. On Linux with Python 3.12, ffmpeg and ffprobe installed, use a directory containing the private media under their original filenames. Use a different directory for all output, outside the repository.

```sh
python -m venv ../analysis-venv
../analysis-venv/bin/pip install av numpy opencv-python-headless scipy
../analysis-venv/bin/python tools/analyze.py ../sources ../analysis
../analysis-venv/bin/python tools/review.py ../sources ../analysis 1 2 3 4 5
../analysis-venv/bin/python tools/fit.py
```

The decoder preserves each original PTS and time base and compares counts with ffprobe. All five start at zero with audio offset zero. V1, V2 and V3 step 512/15360 s. V4 steps 500/14797 s and V5 steps 400/11988 s. Repeated luma frames still occupy time. The analyzer flags exact luma duplicates and candidate cuts, then estimates affine motion separately in the background and gun regions. It logs residual, support, image differences in the HUD, ammo, support hand and receiver regions, luma, Laplacian variance and audio peaks. These are motion and change cues. The ammo region difference is not OCR. Pan, translation and zoom can give similar affine motion. Low support, camera cuts, flashes, spectator views and replays require separate inspection.

The original-frame inspection workflow uses consecutive overlapping overview sheets in presentation order. Read each row left to right. Inspect the original frames around transitions at larger size, including the muzzle, HUD and arms. The 320-image sheets overlap by 16. They provide a sequence overview at 96 × 54 pixels per image. This does not fulfill a full-resolution visual pass. Segments without reliable classifications remain uncertain. A candidate edit count includes unconfirmed flashes. See the intervals before inferring completeness.

## V0 and V6

The host exposed these through its video viewer but did not provide the media bytes to the local decoder. SHA entries are the supplied prefixes. Viewer metadata gives video duration separately from total duration including audio. The viewer returns a research time grid with no original display indexes or stream PTS. Native counts and audio offsets are unknown. Do not add the viewer totals to native-frame totals.

Request consecutive ten-second windows at the viewer's reported rate, 30000/1001 Hz for V0 or 30 Hz for V6, height 54 for navigation. Follow each pagination cursor. For each window save one line per sample in `../analysis/grid0/0.txt`, then `10.txt`, and so on, with returned seconds, a space and the base64 PNG. The analogous V6 directory is `grid6`. The following commands reduce the viewer grid and produce the same overview layout.

```sh
../analysis-venv/bin/python tools/sample.py ../analysis/grid0 29.97002997002997
../analysis-venv/bin/python tools/sample.py ../analysis/grid6 30
../analysis-venv/bin/python tools/review.py ../sources ../analysis 0 6
```

Sample keys are rounded returned seconds times the viewer rate. Duplicate keys on window edges collapse to one. Additional off-grid looks are excluded from the totals. For the V0 raise, request the larger images from 43.71–44.72 s. Read the outer rear ring separately from inner lens detail and normalize coordinates against each returned image size. Estimates and phase ambiguity are in [tuning](../tuning.md).
