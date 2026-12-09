# -*- coding: utf-8 -*-
"""《书页深处》H3 视觉资产生成器

本地 MiniMax H3 只出视频，静态插画的做法：文生短视频 -> 抽第一帧 -> webp。
走本地 ComfyUI (127.0.0.1:8188)，绕开 opencode 内置 image 工具的 provider 配置错误。

用法:
  python h3_asset.py test                 # 单张封面测试
  python h3_asset.py one <tag> <prompt>   # 生成单张
  python h3_asset.py batch                # 批量生成封面+七门场景
"""

import os, sys, json, time, uuid, shutil, subprocess, importlib.util

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUTDIR = os.path.join(BASE, "assets", "img")
TMP = os.path.join(BASE, "assets", "_h3tmp")
os.makedirs(OUTDIR, exist_ok=True)
os.makedirs(TMP, exist_ok=True)

# 复用已验证的 H3 生成器（含 build_workflow / wait / find_output / api）
GEN_PATH = (
    r"C:\Users\HP\Desktop\赛马娘AI语音\07-AI视频赛道\咒术回战_H3动画试片\H3生成器.py"
)
sp = importlib.util.spec_from_file_location("h3gen", GEN_PATH)
gen = importlib.util.module_from_spec(sp)
sp.loader.exec_module(gen)

HOST = gen.HOST
W, H, LEN = gen.W, gen.H, 80  # 帧数太短(24)时 H3 常只画出背景纹理、主体未成形；80帧更稳
# 注意: H3 新版要求短边 768，不能改小。80 帧满足 latent 2 对齐。
FRAME_AT = 0.6  # 取视频 60% 处的帧（后段主体已成形），不取第 0 帧

STYLE = (
    "Traditional Chinese ink wash painting fused with ancient Greek line drawing, "
    "aged rice paper texture, ochre and ink-black and pale celadon palette, "
    "cinnabar red accents, vast negative space, elegant restrained classical atmosphere, "
    "no text, no letters, no words, no watermark, horizontal composition, "
    "fine brushwork, museum quality illustration"
)

PORTRAIT_STYLE = (
    "Traditional Chinese ink wash painting fused with ancient Greek line drawing, "
    "aged rice paper texture, ochre and ink-black and pale celadon palette, "
    "cinnabar red accents, half-length bust portrait, single figure centered, "
    "three-quarter view, calm gaze toward the viewer, plain background, "
    "elegant restrained classical atmosphere, no text, no letters, no words, no watermark, "
    "fine brushwork, museum quality illustration"
)

PORTRAITS = {
    "portrait-achilles": "Achilles, young Greek hero, bronze armor and plumed helmet, proud and sorrowful expression, dark curls",
    "portrait-hector": "Hector, Trojan prince, beard, bronze helmet with horsehair crest, resolute and weary expression",
    "portrait-priam": "Priam, aged Trojan king, long white beard, simple royal robe, grief and dignity in his eyes",
    "portrait-thucydides": "Thucydides, Athenian historian, middle-aged, short beard, plain chiton, holding a scroll, cool observant gaze",
    "portrait-hamlet": "Hamlet, young Danish prince in black doublet and white collar, pale face, brooding melancholic expression",
    "portrait-descartes": "René Descartes, 17th century philosopher, long dark hair, wide lace collar, black coat, thoughtful gaze",
    "portrait-rousseau": "Jean-Jacques Rousseau, 18th century philosopher, dark coat, powdered wig or fur cap, intense thoughtful expression",
    "portrait-nietzsche": "Friedrich Nietzsche, 19th century philosopher, huge walrus mustache, dark suit, piercing eyes, slightly bowed head",
    "portrait-schiller": "Friedrich Schiller, 18th century German poet, tousled hair, open collar, gentle visionary expression",
    "portrait-philos": "Philos, a small gentle book spirit, a floating ink-drop creature with a tiny paper scroll body, two bright eyes, neutral and shy expression",
}

SCENES = {
    "cover": "an open ancient Chinese book on a scholar's desk, seven faint glowing doorways receding into mist, warm oil lamp, flowing scrolls",
    "gate-iliad": "Trojan city walls, wooden ships on the sea, silhouettes of armored warriors, dust and banners",
    "gate-thucydides": "island fortress walls, ancient trireme warships, rolling sea waves, stormy sky",
    "gate-hamlet": "Danish castle towers at night, full moon, a solitary figure silhouette, cold mist",
    "gate-descartes": "winter fireplace, a window, wax block and handwritten manuscripts, warm candlelight",
    "gate-rousseau": "18th century European square, stone fountain, silhouettes of a crowd, soft afternoon light",
    "gate-nietzsche": "Basel study room, stacks of books, an oil lamp, a window opening to mountains",
    "gate-schiller": "summer night garden, linden tree, a lantern, Greek columns, fireflies",
}


def api(path, data=None, timeout=60):
    return gen.api(path, data, timeout)


def make_workflow(prompt, seed):
    """纯文生视频工作流（不给首帧），复用已验证的节点结构。"""
    nodes = {}
    nodes["1"] = {
        "class_type": "UNETLoader",
        "inputs": {"unet_name": gen.MODEL, "weight_dtype": "default"},
    }
    nodes["1b"] = {
        "class_type": "LoraLoaderModelOnly",
        "inputs": {"model": ["1", 0], "lora_name": gen.LORA, "strength_model": 1.0},
    }
    nodes["2"] = {
        "class_type": "CLIPLoader",
        "inputs": {"clip_name": gen.CLIP, "type": "omnigen2"},
    }
    nodes["3"] = {"class_type": "VAELoader", "inputs": {"vae_name": gen.VVAE}}
    nodes["5"] = {
        "class_type": "MiniMaxH3SigmaShift",
        "inputs": {"model": ["1b", 0], "shift_video": 12.0, "shift_audio": 3.0},
    }
    i2v = {
        "clip": ["2", 0],
        "vae": ["3", 0],
        "prompt": prompt,
        "width": W,
        "height": H,
        "length": LEN,
    }
    nodes["7"] = {"class_type": "MiniMaxH3ImageToVideo", "inputs": i2v}
    nodes["12"] = {
        "class_type": "ConditioningZeroOut",
        "inputs": {"conditioning": ["7", 0]},
    }
    nodes["8"] = {
        "class_type": "KSampler",
        "inputs": {
            "model": ["5", 0],
            "seed": seed,
            "steps": 4,
            "cfg": 4.0,
            "sampler_name": "euler",
            "scheduler": "simple",
            "positive": ["7", 0],
            "negative": ["12", 0],
            "latent_image": ["7", 1],
            "denoise": 1.0,
        },
    }
    nodes["9"] = {
        "class_type": "VAEDecode",
        "inputs": {"samples": ["8", 0], "vae": ["3", 0]},
    }
    nodes["10"] = {
        "class_type": "CreateVideo",
        "inputs": {"images": ["9", 0], "fps": 24.0},
    }
    nodes["11"] = {
        "class_type": "SaveVideo",
        "inputs": {
            "video": ["10", 0],
            "filename_prefix": "h3asset_%s" % seed,
            "format": "mp4",
        },
    }
    return nodes


def extract_first_frame(mp4, out_webp, max_kb=1500):
    """抽中后段帧（主体已成形）-> 转 webp，逐步降质直到 <= max_kb。"""
    frame = os.path.join(TMP, "_frame.png")
    # 用 -ss 定位到 60% 处再抽帧
    import subprocess as _sp

    dur_r = _sp.run(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "csv=p=0",
            mp4,
        ],
        capture_output=True,
        text=True,
    )
    dur = float(dur_r.stdout.strip())
    seek = dur * FRAME_AT
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-hide_banner",
            "-loglevel",
            "error",
            "-ss",
            str(seek),
            "-i",
            mp4,
            "-frames:v",
            "1",
            frame,
        ],
        check=True,
    )
    q = 88
    while q >= 40:
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-hide_banner",
                "-loglevel",
                "error",
                "-i",
                frame,
                "-vf",
                "scale=1280:-1",
                "-c:v",
                "libwebp",
                "-quality",
                str(q),
                out_webp,
            ],
            check=True,
        )
        if os.path.getsize(out_webp) <= max_kb * 1024:
            break
        q -= 8
    return out_webp, q


def generate(tag, subject, seed, style=STYLE):
    prompt = subject + ". " + style
    print("=== %s ===" % tag, flush=True)
    print("  prompt:", prompt[:120], "...", flush=True)
    wf = make_workflow(prompt, seed)
    r = api("/prompt", {"prompt": wf, "client_id": str(uuid.uuid4())})
    pid = r.get("prompt_id")
    if not pid:
        raise RuntimeError("提交失败: " + json.dumps(r, ensure_ascii=False)[:400])
    print("  任务ID:", pid, flush=True)
    t0 = time.time()
    hist = gen.wait(pid, timeout=1800)
    # 找输出（h3asset_ 前缀）
    src = None
    for nid, node in hist.get("outputs", {}).items():
        for key in ("video", "videos", "images", "gifs"):
            if key in node:
                for f in node[key]:
                    fn = f.get("filename", "")
                    if fn.startswith("h3asset_"):
                        src = os.path.join(
                            r"C:\Users\HP\Desktop\赛马娘AI语音\07-AI视频赛道\ComfyUI_windows_portable\ComfyUI\output",
                            fn,
                        )
    if not src or not os.path.exists(src):
        raise RuntimeError("输出未找到: " + json.dumps(hist, ensure_ascii=False)[:600])
    mp4 = os.path.join(TMP, tag + ".mp4")
    shutil.copy2(src, mp4)
    webp = os.path.join(OUTDIR, tag + ".webp")
    _, q = extract_first_frame(mp4, webp)
    print(
        "  完成 %.0fs -> %s (%.0fKB, webp q=%d)"
        % (time.time() - t0, webp, os.path.getsize(webp) / 1024, q),
        flush=True,
    )
    return webp


if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else "test"
    if mode == "test":
        generate("cover", SCENES["cover"], 90001)
    elif mode == "one":
        tag = sys.argv[2]
        prompt = sys.argv[3]
        seed = int(sys.argv[4]) if len(sys.argv) > 4 else 90000
        generate(tag, prompt, seed)
    elif mode == "batch":
        # 可指定要生成的 tag：python h3_asset.py batch gate-iliad gate-hamlet
        want = sys.argv[2:] if len(sys.argv) > 2 else list(SCENES.keys())
        items = [(t, SCENES[t]) for t in want if t in SCENES]
        for i, (tag, subject) in enumerate(items):
            seed = 90010 + list(SCENES.keys()).index(tag) + (int(time.time()) % 1000)
            try:
                generate(tag, subject, seed)
            except Exception as e:
                print("  %s 失败: %s" % (tag, str(e)[:300]), flush=True)
        print("批量完成", flush=True)
    elif mode == "portraits":
        # 半身像批量：python h3_asset.py portraits [portrait-achilles ...]
        want = sys.argv[2:] if len(sys.argv) > 2 else list(PORTRAITS.keys())
        items = [t for t in want if t in PORTRAITS]
        for tag in items:
            seed = 93010 + list(PORTRAITS.keys()).index(tag) + (int(time.time()) % 1000)
            try:
                generate(tag, PORTRAITS[tag], seed, style=PORTRAIT_STYLE)
            except Exception as e:
                print("  %s 失败: %s" % (tag, str(e)[:300]), flush=True)
        print("立绘批量完成", flush=True)
