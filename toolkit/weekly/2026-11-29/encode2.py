import json, subprocess, sys
PASS = sys.argv[1]; crf = "2pass"
S = [s for s in json.load(open("timeline.json")) if s["kind"] == "story"]
V = "/home/claude/shorts-videos/videos/"
args = ["ffmpeg", "-v", "error", "-y", "-framerate", "30", "-i", "frames/f%05d.jpg"]
for s in S: args += ["-i", V + s["file"]]
args += ["-i", "mix_lim.wav"]
fl = []; last = "0:v"
for i, s in enumerate(S, 1):
    t0 = s["t0"]; t1 = t0 + s["dur"]
    fl.append(f"[{i}:v]setpts=PTS-STARTPTS+{t0:.4f}/TB,scale=576:1024:flags=lanczos,format=yuv420p[s{i}]")
    y = f"if(lt(t-{t0:.4f}\\,0.35)\\,28+1100*pow(1-(t-{t0:.4f})/0.35\\,2)\\,28)"
    fl.append(f"[{last}][s{i}]overlay=x=672:y='{y}':eval=frame:eof_action=pass:enable='between(t\\,{t0:.4f}\\,{t1 - 0.001:.4f})'[o{i}]")
    last = f"o{i}"
fl.append(f"[{last}]format=yuv420p[vout]")
na = len(S) + 1
args += ["-filter_complex", ";".join(fl), "-map", "[vout]", "-map", f"{na}:a",
         "-af", "loudnorm=I=-14:TP=-1:LRA=11:measured_I=-14.65:measured_TP=-1.83:measured_LRA=1.90:measured_thresh=-24.70:offset=-0.01:linear=true",
         "-c:v", "libx264", "-preset", "slow", "-b:v", "1350k", "-maxrate", "3000k", "-bufsize", "6000k", "-pass", PASS, "-passlogfile", "x264pass", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-shortest", ] + (["out_final.mp4"] if PASS == "2" else ["-f", "mp4", "/dev/null"])
subprocess.run(args, check=True)
