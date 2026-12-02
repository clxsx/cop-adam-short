#!/usr/bin/env python3
"""
diagnose.py — Rick's Clips vs Üretim Short Çok-Boyutlu Teşhis Aracı
Görüntü (kamera hızı, zoom/dolly, speed-ramp patlamaları, kesme/erime geçişleri, görsel ritim)
ve Ses (LUFS/LRA, stereo genişlik, 6-bant frekans dengesi, alt-bas darbe & tiz foley yoğunluğu,
cümle arası ölü boşluklar, geçiş sesi tekrarı, görsel-işitsel senkron) metriklerini aynı yöntemle ölçer.
"""

import json
import math
import os
import re
import subprocess
import sys
from collections import deque
from pathlib import Path
import numpy as np


def probe_duration_and_fps(video_path: str):
    cmd = [
        "ffprobe", "-v", "error",
        "-select_streams", "v:0",
        "-show_entries", "stream=width,height,r_frame_rate:format=duration",
        "-of", "json",
        video_path,
    ]
    out = json.loads(subprocess.check_output(cmd, text=True))
    dur = float(out["format"]["duration"])
    st = out["streams"][0]
    num, den = map(int, st["r_frame_rate"].split("/"))
    fps = num / den if den else 30.0
    return dur, fps, int(st["width"]), int(st["height"])


def measure_loudnorm(video_path: str):
    cmd = [
        "ffmpeg", "-hide_banner", "-i", video_path,
        "-af", "loudnorm=I=-14:TP=-1.8:LRA=3:print_format=json",
        "-f", "null", "-",
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True)
    m = re.search(r"\{\s*\"input_i\"[\s\S]*?\}", proc.stderr)
    if not m:
        return {"lufs": None, "tp": None, "lra": None}
    d = json.loads(m.group(0))
    return {
        "lufs": float(d["input_i"]),
        "tp": float(d["input_tp"]),
        "lra": float(d["input_lra"]),
    }


def load_video_luma_and_chroma(video_path: str, w: int = 180, h: int = 320, fps: int = 30):
    """RGB24 küçük çözünürlükte tüm kareleri okur (altyazı bandını maskelemeye uygun)."""
    cmd = [
        "ffmpeg", "-v", "error", "-i", video_path,
        "-vf", f"fps={fps},scale={w}:{h}:flags=area",
        "-pix_fmt", "rgb24", "-f", "rawvideo", "-",
    ]
    raw = subprocess.check_output(cmd)
    n_frames = len(raw) // (w * h * 3)
    rgb = np.frombuffer(raw[: n_frames * w * h * 3], dtype=np.uint8).reshape((n_frames, h, w, 3)).astype(np.float32)
    luma = 0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]
    return rgb, luma, fps


def analyze_visual_and_camera(rgb: np.ndarray, luma: np.ndarray, fps: float):
    n, h, w = luma.shape
    # Altyazı bölgesini (Y=%63..%78) maskele ki kelime değişimleri kamera/kesme sayılmasın
    y_cap0, y_cap1 = int(h * 0.63), int(h * 0.79)
    valid_mask = np.ones((h, w), dtype=bool)
    valid_mask[y_cap0:y_cap1, :] = False

    # 1. Kareler arası fark ve renk histogramı kayması (kesme vs cross-dissolve tespiti)
    mad = np.zeros(n - 1, dtype=np.float32)
    hist_diff = np.zeros(n - 1, dtype=np.float32)

    # 3x8 bin RGB histogram (altyazı hariç)
    flat_rgb = rgb[:, valid_mask, :]  # (n, P, 3)
    hists = np.zeros((n, 24), dtype=np.float32)
    for c in range(3):
        bins = np.clip((flat_rgb[:, :, c] // 32).astype(np.int32), 0, 7)
        for b in range(8):
            hists[:, c * 8 + b] = np.mean(bins == b, axis=1)

    for i in range(n - 1):
        diff = np.abs(rgb[i + 1, valid_mask, :] - rgb[i, valid_mask, :])
        mad[i] = float(np.mean(diff))
        hist_diff[i] = float(0.5 * np.sum(np.abs(hists[i + 1] - hists[i])))

    # Hard cut tespiti: tek karelik keskin sıçrama
    hard_cuts = []
    win = 8
    for i in range(2, n - 3):
        neighborhood = np.concatenate([mad[max(0, i - win):i - 1], mad[i + 2:min(n - 1, i + win + 1)]])
        base = float(np.median(neighborhood)) if len(neighborhood) else 1.0
        if mad[i] > max(16.0, base * 3.1) and hist_diff[i] > 0.16:
            if mad[i] >= mad[i - 1] and mad[i] >= mad[i + 1]:
                if not hard_cuts or (i - hard_cuts[-1]) >= 6:
                    hard_cuts.append(i)

    # Soft transition (cross-dissolve / whip) tespiti:
    # 0.35 sn öncesi ile 0.35 sn sonrası arasındaki histogram farkı yüksek, ama tek karelik hard cut değil
    look = int(round(0.30 * fps))  # 9 kare
    window_hist_shift = np.zeros(n, dtype=np.float32)
    for i in range(look, n - look):
        window_hist_shift[i] = float(0.5 * np.sum(np.abs(hists[i + look] - hists[i - look])))

    soft_transitions = []
    i = look
    while i < n - look:
        # Hard cut yakınında mı?
        near_hard = any(abs(i - hc) <= look for hc in hard_cuts)
        if not near_hard and window_hist_shift[i] > 0.30:
            # Yerel zirveyi bul
            j = i
            best_j = i
            while j < n - look and window_hist_shift[j] > 0.24 and not any(abs(j - hc) <= look - 2 for hc in hard_cuts):
                if window_hist_shift[j] > window_hist_shift[best_j]:
                    best_j = j
                j += 1
            # Gerçek bir geçiş tepesi mi (sürekli hızlı pan değil, sahne paleti değişimi + orta karelerde yumuşak erime)?
            if window_hist_shift[best_j] > 0.32:
                if not soft_transitions or (best_j - soft_transitions[-1]) >= int(0.75 * fps):
                    soft_transitions.append(best_j)
            i = max(i + 1, j)
        else:
            i += 1

    # Ghost-dissolve tespiti: Yumuşak erime sırasında iki plan birbirine çok benziyorsa (aynı odada yakın açı erimesi)
    # orta karelerde (best_j) piksel farkı düşük ama çift görüntü bulanıklığı oluşur; pre vs post yapısal korelasyon yüksektir.
    ghost_dissolves = 0
    for st in soft_transitions:
        if st - look >= 0 and st + look < n:
            pre_f = luma[st - look][valid_mask]
            post_f = luma[st + look][valid_mask]
            mid_f = luma[st][valid_mask]
            # Eğer orta kare (mid_f) pre ve post'un düz ortalamasına çok yakınsa (gerçek cross-dissolve, kamera hareketi değil)
            # VE pre ile post'un histogram benzerliği yüksekse -> aynı mekanda hayalet dissolve!
            blend_err = float(np.mean(np.abs(mid_f - 0.5 * (pre_f + post_f))))
            h_shift = float(0.5 * np.sum(np.abs(hists[st + look] - hists[st - look])))
            if blend_err < 11.5 and h_shift < 0.52:
                ghost_dissolves += 1

    # Geçiş maskesi: kamera hızını ölçerken kesme ve dissolve karelerini hariç tut
    trans_mask = np.zeros(n - 1, dtype=bool)
    for hc in hard_cuts:
        trans_mask[max(0, hc - 1):min(n - 1, hc + 2)] = True
    for st in soft_transitions:
        trans_mask[max(0, st - 6):min(n - 1, st + 7)] = True

    # 2. Lucas-Kanade Yamalı Optik Akış -> Global Kamera Pan/Tilt + Zoom/Dolly Ayrıştırması
    # Görüntüyü 2x kutu filtresiyle yumuşat (aliasing önleme)
    sm = 0.25 * (luma[:, 0:-1, 0:-1] + luma[:, 1:, 0:-1] + luma[:, 0:-1, 1:] + luma[:, 1:, 1:])
    sh, sw = sm.shape[1], sm.shape[2]

    gy_cells, gx_cells = 6, 4
    cell_h, cell_w = sh // gy_cells, sw // gx_cells
    patch_centers = []
    patch_slices = []
    for cy in range(gy_cells):
        for cx in range(gx_cells):
            y0, y1 = cy * cell_h, (cy + 1) * cell_h
            x0, x1 = cx * cell_w, (cx + 1) * cell_w
            ym = 0.5 * (y0 + y1) / sh
            # Altyazı bandına denk gelen yamaları atla
            if 0.61 <= ym <= 0.80:
                continue
            xm = 0.5 * (x0 + x1) / sw
            patch_centers.append((xm - 0.5, ym - 0.5))
            patch_slices.append((slice(y0, y1), slice(x0, x1)))

    pc = np.array(patch_centers, dtype=np.float32)  # (M, 2)
    rad_denom = float(np.sum(pc[:, 0] ** 2 + pc[:, 1] ** 2)) + 1e-6

    cam_pan = np.zeros(n - 1, dtype=np.float32)
    cam_tilt = np.zeros(n - 1, dtype=np.float32)
    cam_zoom = np.zeros(n - 1, dtype=np.float32)
    local_obj_motion = np.zeros(n - 1, dtype=np.float32)

    for t in range(n - 1):
        if trans_mask[t]:
            continue
        f0 = sm[t]
        f1 = sm[t + 1]
        ix = 0.5 * ((f0[:, 1:] - f0[:, :-1])[:-1, :] + (f1[:, 1:] - f1[:, :-1])[:-1, :])
        iy = 0.5 * ((f0[1:, :] - f0[:-1, :])[:, :-1] + (f1[1:, :] - f1[:-1, :])[:, :-1])
        it = (f1[:-1, :-1] - f0[:-1, :-1])

        us = []
        vs = []
        valid_pc = []
        for idx_p, (sy, sx) in enumerate(patch_slices):
            px = ix[sy, sx]
            py = iy[sy, sx]
            pt = it[sy, sx]
            gxx = float(np.sum(px * px))
            gyy = float(np.sum(py * py))
            gxy = float(np.sum(px * py))
            det = gxx * gyy - gxy * gxy
            if det < 1e4:
                continue
            b1 = -float(np.sum(px * pt))
            b2 = -float(np.sum(py * pt))
            u = (gyy * b1 - gxy * b2) / det
            v = (-gxy * b1 + gxx * b2) / det
            # Çok büyük sıçramaları kırp (coarse-scale sınır)
            u = max(-6.0, min(6.0, u)) / sw * 100.0 * fps  # % frame width / sec
            v = max(-6.0, min(6.0, v)) / sh * 100.0 * fps  # % frame height / sec
            us.append(u)
            vs.append(v)
            valid_pc.append(pc[idx_p])

        if len(us) >= 6:
            u_arr = np.array(us, dtype=np.float32)
            v_arr = np.array(vs, dtype=np.float32)
            vpc = np.array(valid_pc, dtype=np.float32)
            pan = float(np.median(u_arr))
            tilt = float(np.median(v_arr))
            du = u_arr - pan
            dv = v_arr - tilt
            denom = float(np.sum(vpc[:, 0] ** 2 + vpc[:, 1] ** 2)) + 1e-6
            zoom = float(np.sum(vpc[:, 0] * du + vpc[:, 1] * dv) / denom)
            res_u = du - zoom * vpc[:, 0]
            res_v = dv - zoom * vpc[:, 1]
            cam_pan[t] = pan
            cam_tilt[t] = tilt
            cam_zoom[t] = zoom
            local_obj_motion[t] = float(np.median(np.hypot(res_u, res_v)))

    valid_idx = ~trans_mask
    # 3 karelik medyan yumuşatma
    def med3(a):
        if len(a) < 3:
            return a
        out = a.copy()
        for k in range(1, len(a) - 1):
            out[k] = np.median(a[k - 1:k + 2])
        return out

    pan_s = med3(cam_pan)
    tilt_s = med3(cam_tilt)
    zoom_s = med3(cam_zoom)
    cam_speed = np.sqrt(pan_s ** 2 + tilt_s ** 2 + (0.35 * zoom_s) ** 2)
    valid_speed = cam_speed[valid_idx]
    valid_zoom = np.abs(zoom_s[valid_idx])
    valid_obj = local_obj_motion[valid_idx]

    cam_accel = np.abs(np.diff(cam_speed)) * fps
    valid_accel = cam_accel[valid_idx[:-1] & valid_idx[1:]]

    # Sahne içi kamera speed-ramp patlamaları (whip/zoom-punch beatleri)
    cam_bursts = []
    for t in range(3, n - 4):
        if trans_mask[t]:
            continue
        if cam_speed[t] > max(12.0, float(np.median(valid_speed)) * 2.4):
            if cam_speed[t] >= cam_speed[t - 1] and cam_speed[t] >= cam_speed[t + 1]:
                if not cam_bursts or (t - cam_bursts[-1]) >= int(0.55 * fps):
                    cam_bursts.append(t)

    all_beats = sorted(set(hard_cuts + soft_transitions + cam_bursts))
    dur_sec = n / fps
    beat_times = [0.0] + [b / fps for b in all_beats] + [dur_sec]
    beat_gaps = np.diff(beat_times)

    total_cuts_and_trans = len(hard_cuts) + len(soft_transitions)
    hard_cut_share = (len(hard_cuts) / total_cuts_and_trans * 100.0) if total_cuts_and_trans > 0 else 0.0

    med_spd = float(np.median(valid_speed)) if len(valid_speed) else 0.0
    p90_spd = float(np.percentile(valid_speed, 90)) if len(valid_speed) else 0.0
    p95_spd = float(np.percentile(valid_speed, 95)) if len(valid_speed) else 0.0

    return {
        "hard_cuts": len(hard_cuts),
        "hard_cuts_per_min": round(len(hard_cuts) / dur_sec * 60.0, 1),
        "soft_transitions": len(soft_transitions),
        "soft_transitions_per_min": round(len(soft_transitions) / dur_sec * 60.0, 1),
        "ghost_dissolves": ghost_dissolves,
        "hard_cut_share_pct": round(hard_cut_share, 1),
        "cam_whip_bursts": len(cam_bursts),
        "cam_whip_bursts_per_min": round(len(cam_bursts) / dur_sec * 60.0, 1),
        "visual_beats_per_min": round(len(all_beats) / dur_sec * 60.0, 1),
        "mean_beat_gap_sec": round(float(np.mean(beat_gaps)), 2),
        "max_beat_gap_sec": round(float(np.max(beat_gaps)), 2),
        "cam_speed_median_pct_s": round(med_spd, 2),
        "cam_speed_p90_pct_s": round(p90_spd, 2),
        "cam_speed_p95_pct_s": round(p95_spd, 2),
        "cam_speed_burst_ratio": round(p95_spd / max(0.25, med_spd), 2),
        "cam_zoom_p90_pct_s": round(float(np.percentile(valid_zoom, 90)) if len(valid_zoom) else 0.0, 2),
        "cam_accel_p90": round(float(np.percentile(valid_accel, 90)) if len(valid_accel) else 0.0, 1),
        "obj_motion_median": round(float(np.median(valid_obj)) if len(valid_obj) else 0.0, 2),
        "dead_static_frames_pct": round(float(np.mean((valid_speed + valid_obj) < 1.2) * 100.0), 1),
        "_event_frames": {
            "hard_cuts": hard_cuts,
            "soft_transitions": soft_transitions,
            "cam_bursts": cam_bursts,
            "all_beats_sec": [round(b / fps, 2) for b in all_beats],
            "trans_mask": trans_mask,
        },
    }


def _spans_from_times(times, max_gap=0.55, min_dur=0.40):
    ts = sorted(set(times))
    if not ts:
        return []
    spans = []
    s = e = ts[0]
    for x in ts[1:]:
        if x - e <= max_gap:
            e = x
        else:
            spans.append((s, e))
            s = e = x
    spans.append((s, e))
    return [(round(a, 1), round(b, 1)) for a, b in spans if (b - a) >= min_dur]


def analyze_frame_defects(rgb: np.ndarray, luma: np.ndarray, trans_mask: np.ndarray, fps: float):
    """
    Piksel & kontur tabanlı otomatik görsel kusur dedektörü (sahne dosyasına bakmadan doğrudan MP4'ten yakalar):
    1) Tıkanma / Tek-Renk Blob / Sırttan Kafa (occluded_blob): Ekranın ortasını ne olduğu anlaşılmayan düz yüzey,
       karanlık yakın silindir veya yüzsüz kafa arkası kapladığında.
    2) Kenarda Kesilen / Yarım Kalan Kafa (edge_head_clip): Karakter kafası ekranın üst/alt/sağ/sol sınırında kesildiğinde.
    3) İç İçe Geçen Kafa (merged_heads): İki karakter kafası 3B uzayda birbirinin içine girip tek kütle olduğunda.
    """
    n, H, W, _ = rgb.shape
    stride = max(1, int(round(fps / 6.0)))  # ~6 Hz örnekleme (hızlı & tam kapsayıcı)
    sample_indices = [i for i in range(0, n - 1, stride) if not trans_mask[i]]
    if not sample_indices:
        return {
            "occluded_blob_pct": 0.0,
            "occluded_blob_spans": [],
            "edge_head_clip_pct": 0.0,
            "edge_head_clip_spans": [],
            "merged_heads_pct": 0.0,
            "merged_heads_spans": [],
        }

    occlusion_times = []
    edge_clip_times = []
    merged_times = []

    for fi in sample_indices:
        f = rgb[fi]
        L = luma[fi]
        S = np.max(f, axis=-1) - np.min(f, axis=-1)
        t_sec = round(fi / fps, 2)

        # 1A. Düz / Karanlık Yakın Tıkanma Plakası (aktif orta kadraj Y=%12.5..62, X=%8..92)
        subL = L[int(H * 0.125):int(H * 0.62), int(W * 0.08):int(W * 0.92)]
        gx = np.abs(subL[:, 1:] - subL[:, :-1])
        gy = np.abs(subL[1:, :] - subL[:-1, :])
        g = gx[:-1, :] + gy[:, :-1]
        edge_pct = float(np.mean(g > 18.0) * 100.0)
        smooth_pct = float(np.mean(g < 3.8) * 100.0)
        bright_pct = float(np.mean(subL > 212.0) * 100.0)

        left75_L = L[int(H * 0.14):int(H * 0.62), int(W * 0.06):int(W * 0.79)]
        lgx = np.abs(left75_L[:, 1:] - left75_L[:, :-1])
        lgy = np.abs(left75_L[1:, :] - left75_L[:-1, :])
        lg = lgx[:-1, :] + lgy[:, :-1]
        dark_slab = (
            float(np.mean(left75_L < 82.0) * 100.0) > 68.0
            and float(np.mean(lg > 18.0) * 100.0) < 7.8
            and float(np.mean(left75_L > 195.0) * 100.0) < 9.0
        )
        flat_slab = edge_pct < 4.0 and smooth_pct > 76.0 and bright_pct < 12.0

        is_occluded = flat_slab or dark_slab

        # 1B. Sırttan Kafa (Back-of-Head): İntegral görüntü ile >=44x44 saf beyaz yüzsüz kafa diski + üstte saç + yanda kontur
        if not is_occluded:
            white_px = (L > 220.0) & (S < 26.0)
            white_px[int(H * 0.63):int(H * 0.80), :] = False
            iw = np.pad(np.cumsum(np.cumsum(white_px.astype(np.int32), axis=0), axis=1), ((1, 0), (1, 0)))
            dark_px = L < 95.0
            idark = np.pad(np.cumsum(np.cumsum(dark_px.astype(np.int32), axis=0), axis=1), ((1, 0), (1, 0)))
            hair_px = (L < 115.0) | ((S > 32.0) & ((f[..., 2] - f[..., 0]) < 35.0))
            ihair = np.pad(np.cumsum(np.cumsum(hair_px.astype(np.int32), axis=0), axis=1), ((1, 0), (1, 0)))

            def rsum(ii, y0, y1, x0, x1):
                return int(ii[y1, x1] - ii[y0, x1] - ii[y1, x0] + ii[y0, x0])

            box = 44
            for cy in range(28, int(H * 0.54), 8):
                if is_occluded:
                    break
                for cx in range(16, W - box - 16, 8):
                    if rsum(iw, cy, cy + box, cx, cx + box) >= int(box * box * 0.96):
                        # Genişletilmiş kafa bölgesinde hiç göz/ağız mürekkebi olmamalı (yakın plan yüzleri eler!)
                        ext_dark = rsum(idark, max(0, cy - 6), min(H, cy + box + 12), max(0, cx - 10), min(W, cx + box + 10))
                        inner_dark = rsum(idark, cy + 4, cy + box - 4, cx + 4, cx + box - 4)
                        h_above = rsum(ihair, max(0, cy - 26), cy, cx + 4, cx + box - 4)
                        l_ink = rsum(idark, cy + 6, cy + box - 6, max(0, cx - 18), cx)
                        r_ink = rsum(idark, cy + 6, cy + box - 6, cx + box, min(W, cx + box + 18))
                        below_white = rsum(iw, min(H, cy + 72), min(H, cy + 98), cx + 6, cx + box - 6)
                        if (
                            inner_dark == 0
                            and ext_dark < 95
                            and below_white < int(26 * (box - 12) * 0.45)
                            and h_above >= int(22 * (box - 8) * 0.48)
                            and (l_ink >= 16 or r_ink >= 16)
                        ):
                            is_occluded = True
                            break

        if is_occluded:
            occlusion_times.append(t_sec)

        # 2. Bağlı Bileşen (Connected-Component) Kafa Kontur Analizi (İç İçe Kafa & Kenar Kafa Kesilmesi)
        mask = (L > 168.0) & (S < 34.0)
        mask[int(H * 0.64):int(H * 0.79), :] = False
        visited = np.zeros((H, W), dtype=bool)
        ys, xs = np.where(mask)

        for sy, sx in zip(ys, xs):
            if visited[sy, sx]:
                continue
            q = deque([(sy, sx)])
            visited[sy, sx] = True
            pts_y = []
            pts_x = []
            bound_perim = 0
            dark_perim = 0
            tot_perim = 0
            while q:
                cy, cx = q.popleft()
                pts_y.append(cy)
                pts_x.append(cx)
                for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
                    if 0 <= ny < H and 0 <= nx < W:
                        if not mask[ny, nx]:
                            if ny < int(H * 0.635) or ny > int(H * 0.795):
                                tot_perim += 1
                                if L[ny, nx] < 100.0:
                                    dark_perim += 1
                                if L[ny, nx] < 115.0 or S[ny, nx] > 32.0:
                                    bound_perim += 1
                        elif not visited[ny, nx]:
                            visited[ny, nx] = True
                            q.append((ny, nx))

            area = len(pts_y)
            if area < 420 or area > 22000 or tot_perim < 30:
                continue
            # Mavi gökyüzündeki beyaz bulutları (dark_perim ~ 0) %100 ele; gerçek kafa konturunda koyu mürekkep vardır!
            if (bound_perim / float(tot_perim)) < 0.58 or (dark_perim / float(tot_perim)) < 0.30:
                continue

            py = np.array(pts_y)
            px = np.array(pts_x)
            comp_L = L[py, px]
            if float(np.mean(comp_L > 220.0)) < 0.45:
                continue

            y0, y1 = int(py.min()), int(py.max())
            x0, x1 = int(px.min()), int(px.max())
            bw = x1 - x0 + 1
            bh = y1 - y0 + 1
            if bw < 20 or bh < 20:
                continue
            fill = area / float(bw * bh)
            if fill < 0.46 or fill > 0.85:
                continue

            comp_grid = np.zeros((bh, bw), dtype=bool)
            comp_grid[py - y0, px - x0] = True
            top_row_w = int(np.sum(comp_grid[min(2, bh - 1), :]))
            mid_row_w = int(np.sum(comp_grid[bh // 2, :]))
            if top_row_w > int(mid_row_w * 0.84) and y0 > 3:
                continue

            has_hair_cap = y0 <= 3
            if y0 > 3:
                cap_L = L[max(0, y0 - 16):y0 + 3, max(0, x0 + bw // 6):min(W, x1 - bw // 6 + 1)]
                cap_S = S[max(0, y0 - 16):y0 + 3, max(0, x0 + bw // 6):min(W, x1 - bw // 6 + 1)]
                if cap_L.size > 0:
                    has_hair_cap = float(np.mean((cap_L < 120.0) | (cap_S > 30.0))) > 0.35

            cy0 = y0 + int(bh * 0.22)
            cy1 = max(cy0 + 2, y0 + int(bh * 0.78))
            cx0 = x0 + int(bw * 0.12)
            cx1 = max(cx0 + 2, x1 - int(bw * 0.12))
            core_L = L[cy0:cy1, cx0:cx1]
            core_S = S[cy0:cy1, cx0:cx1]
            dark_ink = int(np.sum((core_L < 80.0) & (core_S < 40.0)))

            # 2A. İç İçe Geçen 2 Kafa (yatayda >=1.75 oranlı çift loblu birleşik kafa kütlesi!)
            if area >= 2600 and (bw / float(bh)) >= 1.75 and has_hair_cap and dark_ink >= 24:
                col_heights = np.sum(comp_grid, axis=0)
                left_peak = int(np.max(col_heights[int(bw * 0.12):int(bw * 0.42)]))
                right_peak = int(np.max(col_heights[int(bw * 0.58):int(bw * 0.88)]))
                mid_pinch = int(np.min(col_heights[int(bw * 0.44):int(bw * 0.56)]))
                if (
                    left_peak >= int(bh * 0.62)
                    and right_peak >= int(bh * 0.62)
                    and mid_pinch >= int(bh * 0.30)
                    and mid_pinch <= int(min(left_peak, right_peak) * 0.96)
                ):
                    merged_times.append(t_sec)

            # 2B. Kenarda Kesilen / Yarım Kalan Kafa (çerçeve sınırında >=26px düz kesik + saç + yüz mürekkebi)
            max_cut = max(
                int(np.sum(px <= 1)),
                int(np.sum(px >= W - 2)),
                int(np.sum(py <= 1)),
                int(np.sum(py >= H - 2)),
            )
            if max_cut >= 26 and 420 <= area <= 9500 and bw <= 112 and bh <= 125 and dark_ink >= 6 and has_hair_cap:
                edge_clip_times.append(t_sec)

    occ_spans = _spans_from_times(occlusion_times)
    clip_spans = _spans_from_times(edge_clip_times)
    mrg_spans = _spans_from_times(merged_times)

    def valid_count(times, spans):
        return sum(1 for t in set(times) if any(a - 0.05 <= t <= b + 0.05 for a, b in spans))

    total_s = len(sample_indices)
    return {
        "occluded_blob_pct": round(valid_count(occlusion_times, occ_spans) / total_s * 100.0, 1),
        "occluded_blob_spans": [f"{a}-{b}s" for a, b in occ_spans],
        "edge_head_clip_pct": round(valid_count(edge_clip_times, clip_spans) / total_s * 100.0, 1),
        "edge_head_clip_spans": [f"{a}-{b}s" for a, b in clip_spans],
        "merged_heads_pct": round(valid_count(merged_times, mrg_spans) / total_s * 100.0, 1),
        "merged_heads_spans": [f"{a}-{b}s" for a, b in mrg_spans],
    }


def analyze_audio(video_path: str, visual_events: dict, fps: float):
    sr = 48000
    cmd = [
        "ffmpeg", "-v", "error", "-i", video_path,
        "-vn", "-ac", "2", "-ar", str(sr), "-f", "f32le", "-",
    ]
    raw = subprocess.check_output(cmd)
    pcm = np.frombuffer(raw, dtype=np.float32).reshape((-1, 2))
    left, right = pcm[:, 0], pcm[:, 1]
    mid = 0.5 * (left + right)
    side = 0.5 * (left - right)
    dur = len(mid) / sr

    mid_e = float(np.mean(mid ** 2)) + 1e-12
    side_e = float(np.mean(side ** 2)) + 1e-12
    stereo_side_db = 10.0 * math.log10(side_e / mid_e)

    # STFT (25ms pencere = 1200 örnek, 10ms adım = 480 örnek -> 100 Hz çözünürlük)
    win_len = 1200
    hop = 480
    n_frames = max(1, (len(mid) - win_len) // hop)
    window = np.hanning(win_len).astype(np.float32)
    idx = np.arange(win_len)[None, :] + (np.arange(n_frames) * hop)[:, None]
    frames = mid[idx] * window[None, :]
    spec = np.abs(np.fft.rfft(frames, axis=1))
    freqs = np.fft.rfftfreq(win_len, d=1.0 / sr)
    power = (spec ** 2) / win_len

    def band_power(f_lo, f_hi):
        m = (freqs >= f_lo) & (freqs < f_hi)
        return np.sum(power[:, m], axis=1) + 1e-12

    p_total = band_power(20, 20000)
    p_sub = band_power(25, 90)
    p_bass = band_power(90, 250)
    p_lowmid = band_power(250, 800)
    p_voice = band_power(800, 3500)
    p_foley = band_power(3500, 8500)
    p_air = band_power(8500, 16000)

    total_mean = float(np.mean(p_total))
    rel_db = lambda p: round(10.0 * math.log10(float(np.mean(p)) / total_mean), 1)

    # Konuşma bandı (300-3400 Hz) zarfı -> ölü boşluklar / duraksamalar ve 0:00 kanca başlangıç gecikmesi
    p_speech_core = band_power(300, 3400)
    speech_db = 10.0 * np.log10(p_speech_core)
    speech_p75 = float(np.percentile(speech_db, 75))
    # Konuşmanın sustuğu anlar: tepe konuşma seviyesinin 15 dB altı
    speech_inactive = speech_db < (speech_p75 - 15.0)
    active_indices = np.where(10.0 * np.log10(p_total) > float(np.percentile(10.0 * np.log10(p_total), 75)) - 14.0)[0]
    hook_onset_ms = int(active_indices[0] * 10) if len(active_indices) else 0

    # Duraksama uzunlukları (>0.28 sn)
    pauses = []
    run = 0
    for i, inac in enumerate(speech_inactive):
        if inac:
            run += 1
        else:
            if run >= 28:  # >= 0.28 sn (baş ve son 0.2s hariç)
                t_start = (i - run) * 0.01
                t_end = i * 0.01
                if t_start > 0.15 and t_end < dur - 0.25:
                    pauses.append(round(run * 0.01, 3))
            run = 0

    # Konuşma boşluklarında arka plan (BGM + Ambience + SFX kuyruğu) seviyesi ve tiz/ortam zenginliği
    total_db = 10.0 * np.log10(p_total)
    if np.sum(speech_inactive) > 15:
        gap_floor_db = float(np.percentile(total_db[speech_inactive], 50))
        gap_foley_db = float(np.percentile(10.0 * np.log10(p_foley[speech_inactive] + p_air[speech_inactive]), 50))
    else:
        gap_floor_db = float(np.percentile(total_db, 15))
        gap_foley_db = float(np.percentile(10.0 * np.log10(p_foley + p_air), 15))

    # Alt-bas darbe (boom/slam/thud/thunder: 25-95 Hz pozitif enerji sıçramaları)
    sub_db = 10.0 * np.log10(p_sub)
    sub_diff = np.maximum(0.0, sub_db[2:] - sub_db[:-2])
    sub_hits = []
    for i in range(2, len(sub_diff) - 2):
        if sub_diff[i] > 5.5 and sub_db[i + 2] > float(np.median(sub_db)) + 6.5:
            if sub_diff[i] >= sub_diff[i - 1] and sub_diff[i] >= sub_diff[i + 1]:
                if not sub_hits or (i - sub_hits[-1]) >= 18:
                    sub_hits.append(i * 0.01)

    # Tiz foley / mekanik / çıtırtı transient'ları (4.2-15 kHz spektral akı)
    hi_mask = (freqs >= 4200) & (freqs <= 15000)
    hi_log = np.log1p(spec[:, hi_mask] * 50.0)
    hi_flux = np.mean(np.maximum(0.0, hi_log[1:] - hi_log[:-1]), axis=1)
    flux_med = float(np.median(hi_flux)) + 1e-6
    foley_hits = []
    for i in range(2, len(hi_flux) - 2):
        if hi_flux[i] > max(0.08, flux_med * 2.5):
            if hi_flux[i] >= hi_flux[i - 1] and hi_flux[i] >= hi_flux[i + 1]:
                if not foley_hits or (i - foley_hits[-1]) >= 14:
                    foley_hits.append(i * 0.01)

    # Tüm ses aksanları (alt-bas + tiz foley + genel enerji sıçraması)
    tot_diff = np.maximum(0.0, total_db[2:] - total_db[:-2])
    broadband_hits = [
        i * 0.01
        for i in range(2, len(tot_diff) - 2)
        if tot_diff[i] > 5.0 and tot_diff[i] >= tot_diff[i - 1] and tot_diff[i] >= tot_diff[i + 1]
    ]
    all_audio_accents = sorted(sub_hits + foley_hits + broadband_hits)

    # Görsel vuruşların (kesme / geçiş / kamera whip) ±160ms içinde ses aksanıyla senkron oranı
    vis_beats = visual_events["all_beats_sec"]
    synced = 0
    for vb in vis_beats:
        if any(abs(ab - vb) <= 0.16 for ab in all_audio_accents):
            synced += 1
    av_sync_pct = (synced / len(vis_beats) * 100.0) if vis_beats else 0.0

    # Geçiş noktalarındaki ses imzası benzerliği (tekrarlayan aynı whoosh.wav tespiti!)
    trans_secs = [f / fps for f in visual_events["soft_transitions"]]
    trans_audio_vecs = []
    for ts in trans_secs:
        f_idx = int(ts * 100)
        if 15 <= f_idx < n_frames - 15:
            vec = np.mean(np.log1p(spec[f_idx - 10:f_idx + 15, :120]), axis=0)
            norm = np.linalg.norm(vec) + 1e-8
            trans_audio_vecs.append(vec / norm)

    whoosh_clone_similarity = 0.0
    if len(trans_audio_vecs) >= 3:
        sims = []
        for a in range(len(trans_audio_vecs)):
            for b in range(a + 1, len(trans_audio_vecs)):
                sims.append(float(np.dot(trans_audio_vecs[a], trans_audio_vecs[b])))
        whoosh_clone_similarity = round(float(np.mean(sims)), 3)

    # Konuşma hece modülasyon hızı (2-9 Hz zarf FFT tepesi)
    env = np.sqrt(p_speech_core)
    env = env - np.mean(env)
    env_fft = np.abs(np.fft.rfft(env * np.hanning(len(env))))
    env_freqs = np.fft.rfftfreq(len(env), d=0.01)
    mod_mask = (env_freqs >= 2.5) & (env_freqs <= 8.5)
    syllable_hz = float(np.sum(env_freqs[mod_mask] * env_fft[mod_mask]) / (np.sum(env_fft[mod_mask]) + 1e-9))

    return {
        "hook_onset_ms": hook_onset_ms,
        "stereo_side_to_mid_db": round(stereo_side_db, 1),
        "spectrum_rel_db": {
            "sub_25_90": rel_db(p_sub),
            "bass_90_250": rel_db(p_bass),
            "lowmid_250_800": rel_db(p_lowmid),
            "voice_800_3500": rel_db(p_voice),
            "foley_3500_8500": rel_db(p_foley),
            "air_8500_16000": rel_db(p_air),
        },
        "speech_active_pct": round(float(np.mean(~speech_inactive) * 100.0), 1),
        "pauses_gt_280ms_count": len(pauses),
        "pauses_gt_280ms_total_sec": round(float(sum(pauses)), 2),
        "max_pause_sec": round(max(pauses) if pauses else 0.0, 2),
        "syllable_mod_hz": round(syllable_hz, 2),
        "gap_ambience_floor_db": round(gap_floor_db, 1),
        "gap_high_foley_floor_db": round(gap_foley_db, 1),
        "sub_impacts_per_min": round(len(sub_hits) / dur * 60.0, 1),
        "crisp_foley_hits_per_min": round(len(foley_hits) / dur * 60.0, 1),
        "av_beat_sync_pct": round(av_sync_pct, 1),
        "transition_audio_clone_sim": whoosh_clone_similarity,
    }


def diagnose_one(video_path: str):
    dur, fps, w, h = probe_duration_and_fps(video_path)
    loud = measure_loudnorm(video_path)
    rgb, luma, used_fps = load_video_luma_and_chroma(video_path, w=180, h=320, fps=30)
    vis = analyze_visual_and_camera(rgb, luma, used_fps)
    ev = vis.pop("_event_frames")
    defects = analyze_frame_defects(rgb, luma, ev["trans_mask"], used_fps)
    vis.update(defects)
    aud = analyze_audio(video_path, ev, used_fps)
    return {
        "file": os.path.basename(video_path),
        "duration_sec": round(dur, 2),
        "resolution": f"{w}x{h}",
        "fps": round(fps, 2),
        "loudness": loud,
        "visual": vis,
        "audio": aud,
    }


def print_comparison_table(results):
    headers = [r["file"].replace("ricks-clips-", "RC-").replace(".mp4", "") for r in results]
    rows = [
        ("Süre (sn)", [r["duration_sec"] for r in results]),
        ("0:00 Kanca Ses Gecikmesi (ms)", [r["audio"]["hook_onset_ms"] for r in results]),
        ("LUFS / LRA (LU)", [f'{r["loudness"]["lufs"]}/{r["loudness"]["lra"]}' for r in results]),
        ("Stereo Genişlik (Side/Mid dB)", [r["audio"]["stereo_side_to_mid_db"] for r in results]),
        ("Sert Kesme / dk", [r["visual"]["hard_cuts_per_min"] for r in results]),
        ("Yumuşak Geçiş / dk", [r["visual"]["soft_transitions_per_min"] for r in results]),
        ("Aynı Sahne Hayalet Dissolve", [r["visual"]["ghost_dissolves"] for r in results]),
        ("Sert Kesme Oranı (%)", [r["visual"]["hard_cut_share_pct"] for r in results]),
        ("Kamera Whip/Burst / dk", [r["visual"]["cam_whip_bursts_per_min"] for r in results]),
        ("Toplam Görsel Beat / dk", [r["visual"]["visual_beats_per_min"] for r in results]),
        ("Ort. Beat Aralığı (sn)", [r["visual"]["mean_beat_gap_sec"] for r in results]),
        ("Maks. Durağan Boşluk (sn)", [r["visual"]["max_beat_gap_sec"] for r in results]),
        ("Kamera Medyan Hız (%/sn)", [r["visual"]["cam_speed_median_pct_s"] for r in results]),
        ("Kamera P95 Tepe Hız (%/sn)", [r["visual"]["cam_speed_p95_pct_s"] for r in results]),
        ("Kamera Speed-Ramp Oranı (P95/Med)", [r["visual"]["cam_speed_burst_ratio"] for r in results]),
        ("Kamera Zoom/Dolly P90 (%/sn)", [r["visual"]["cam_zoom_p90_pct_s"] for r in results]),
        ("Kamera İvme P90 (%/sn²)", [r["visual"]["cam_accel_p90"] for r in results]),
        ("Ölü/Statik Kare (%)", [r["visual"]["dead_static_frames_pct"] for r in results]),
        ("Tıkanma / Blob / Sırt (%)", [r["visual"]["occluded_blob_pct"] for r in results]),
        ("Kenar Kafa Kesilmesi (%)", [r["visual"]["edge_head_clip_pct"] for r in results]),
        ("İç İçe Geçen Kafa (%)", [r["visual"]["merged_heads_pct"] for r in results]),
        ("Konuşma Aktif Oranı (%)", [r["audio"]["speech_active_pct"] for r in results]),
        ("Duraksama >280ms (adet / top sn)", [f'{r["audio"]["pauses_gt_280ms_count"]} ({r["audio"]["pauses_gt_280ms_total_sec"]}s)' for r in results]),
        ("Hece Modülasyon Hızı (Hz)", [r["audio"]["syllable_mod_hz"] for r in results]),
        ("Boşluk Ortam Tabanı (dB)", [r["audio"]["gap_ambience_floor_db"] for r in results]),
        ("Alt-Bas Darbe (25-90Hz / dk)", [r["audio"]["sub_impacts_per_min"] for r in results]),
        ("Tiz Foley/Efekt (4-15kHz / dk)", [r["audio"]["crisp_foley_hits_per_min"] for r in results]),
        ("Spektrum Sub / Foley / Air (dB)", [
            f'{r["audio"]["spectrum_rel_db"]["sub_25_90"]} / {r["audio"]["spectrum_rel_db"]["foley_3500_8500"]} / {r["audio"]["spectrum_rel_db"]["air_8500_16000"]}'
            for r in results
        ]),
        ("Görsel-İşitsel Beat Senkron (%)", [r["audio"]["av_beat_sync_pct"] for r in results]),
        ("Geçiş Sesi Klon Benzerliği", [r["audio"]["transition_audio_clone_sim"] for r in results]),
    ]

    col_w = [max(32, max(len(r[0]) for r in rows))] + [max(16, len(h) + 2) for h in headers]
    sep = "+-" + "-+-".join("-" * w for w in col_w) + "-+"
    print(sep)
    print("| " + " | ".join([f"{'Metrik':<{col_w[0]}}"] + [f"{h:>{col_w[i+1]}}" for i, h in enumerate(headers)]) + " |")
    print(sep)
    for label, vals in rows:
        cells = [f"{label:<{col_w[0]}}"] + [f"{str(v):>{col_w[i+1]}}" for i, v in enumerate(vals)]
        print("| " + " | ".join(cells) + " |")
    print(sep)

    for r in results:
        v = r["visual"]
        notes = []
        if v.get("occluded_blob_spans"):
            notes.append(f"Tıkanma/Blob/Sırt: {', '.join(v['occluded_blob_spans'])}")
        if v.get("edge_head_clip_spans"):
            notes.append(f"Kenar Kafa Kesilmesi: {', '.join(v['edge_head_clip_spans'])}")
        if v.get("merged_heads_spans"):
            notes.append(f"İç İçe Kafa: {', '.join(v['merged_heads_spans'])}")
        if notes:
            print(f"[!] Görsel Kusur Tespiti ({r['file']}): " + " | ".join(notes))


def main():
    args = sys.argv[1:]
    json_out = None
    files = []
    i = 0
    while i < len(args):
        if args[i] == "--json" and i + 1 < len(args):
            json_out = args[i + 1]
            i += 2
        else:
            files.append(args[i])
            i += 1

    if not files:
        print("Kullanım: python3 diagnose.py [--json rapor.json] <video1.mp4> <video2.mp4> ...")
        sys.exit(1)

    results = [diagnose_one(f) for f in files]
    print_comparison_table(results)
    if json_out:
        Path(json_out).write_text(json.dumps(results, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"\nJSON rapor kaydedildi: {json_out}")


if __name__ == "__main__":
    main()
