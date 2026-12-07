# Stickman Short — Rick's Clips-Style 3D Shorts Engine & Agent Skill, Built Entirely in Code

A project for producing 9:16 YouTube Shorts in the style of Rick's Clips, **100% free** and **entirely in code** (Three.js 3D Cel-Shaded Toon Engine + HyperFrames + free Edge TTS + procedural SFX/BGM), with no video-generating AI or paid services of any kind.

## Requirements (All Free — Windows / macOS / Linux)
1. **Node.js 22+** (`node -v`)
2. **FFmpeg** (`ffmpeg -version`)
3. **Free voiceover (optional, if you won't be using your own voice):** [`uv`](https://docs.astral.sh/uv/) (`uvx` downloads it automatically) **or** Python + `pip install edge-tts`
4. An AI coding agent (Antigravity, Claude Code, Codex, etc.) — it automatically picks up the `.agents/skills/cop-adam-short/SKILL.md` file.

## One-Command Setup

```bash
npm install
```

*(If HyperFrames didn't download its headless browser during the first render, you can run `npx hyperframes browser ensure` once.)*

## How to Use

### 1. Automatic Production with an Agent (Recommended)
Open this folder in your agent and just tell it your topic:
> *"Using the stickman short skill, make me a 60-second short on 'why are airplane windows round?'"*

The agent will automatically:
1. Write a 5-act Rick's Clips script,
2. Generate a free Turkish voiceover (`voice.mp3`) and 1–3 word captions (`captions.js`),
3. Create SFX and BGM to fit the scene,
4. Code the 3D toon characters, environment, visual gags and 30 fps camera,
5. Check the frames and output the final MP4 at `1080×1920 @ 30fps`, `-14.0 LUFS`.

### 2. If You Want to Use Your Own Voice
Just give the agent an audio file (`.wav` / `.mp3`) you recorded with your own microphone and tell it:
> *"Use my `kendi-sesim.wav` file for the voiceover."*

Or with the manual command:
```bash
node .agents/skills/cop-adam-short/scripts/tts.mjs \
  --project projects/benim-videom \
  --custom-audio kendi-sesim.wav \
  --script projects/benim-videom/script.txt
```

## Folder Structure

```text
.
├── .agents/skills/cop-adam-short/   # Portable Agent Skill + free TTS/SFX/mastering scripts
├── engine/                          # Reusable 3D Toon Stickman Engine (Three.js)
│   ├── toon.js                      # Cel-shading + black outline + lighting presets
│   ├── stickman.js                  # 3D puppet rig, 10+ expressions, hats, outfits, bruising/steam
│   ├── props.js                     # Room, table, door, red button, clock, breaker panel, key rack
│   ├── camera.js                    # Continuous 30 fps camera choreography and shake
│   ├── captions.js                  # Single-line, white with black outline Rick's Clips captions
│   └── director.js                  # 0.4 s cross-dissolve between scenes + HyperFrames bridge
├── projects/                        # Your Shorts are written here (not in the repo; created on first use)
└── referans/                        # Put 2–3 Shorts in the style you like here yourself (no copyrighted videos in the repo)
```

## Reference Videos
The repo doesn't include other channels' videos. Put 2–3 Shorts in the style you want to emulate into the `referans/` folder and first tell the agent "watch these and figure out the style"; then give it your own topic using the skill. Take the style, but build the story and the world yourself.

## License
The code and skill in this repo are under the [MIT License](LICENSE): you may copy, modify, adapt them to your own style, and use them in commercial work. The only condition is that when redistributing the code (or a substantial portion of it), you keep the copyright and permission notice in the `LICENSE` file.

The videos you produce with this engine are yours; you may publish them commercially, including with ad revenue. Crediting the source in the video or description is not required.

## Font
`engine/fonts/NotoSans-Black.ttf` — SIL Open Font License 1.1 (`engine/fonts/OFL.txt`). The font is not covered by the MIT License and is distributed under its own license.
