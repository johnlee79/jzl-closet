"""오르골 캐롤 합성 — 고요한 밤(잔잔), 징글벨(경쾌)
곡은 저작권이 끝난 옛 캐롤이고, 소리는 여기서 직접 합성합니다(남의 음원을 쓰지 않음)."""
import numpy as np
from scipy.signal import fftconvolve
from scipy.io import wavfile

SR = 44100
NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def midi(name):
    # 예: 'G4', "C5", 'F#4', 'Bb3'
    p = NOTE[name[0]]
    rest = name[1:]
    if rest[0] == '#':
        p += 1
        rest = rest[1:]
    elif rest[0] == 'b':
        p -= 1
        rest = rest[1:]
    return 12 * (int(rest) + 1) + p


def freq(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def tine(m, dur, vel=1.0):
    """오르골 한 음. 맑게 울리고 천천히 사라집니다."""
    f = freq(m)
    n = int(SR * (dur + 2.8))
    t = np.arange(n) / SR
    tau = 1.5 * (440 / f) ** 0.35  # 낮은 음일수록 길게
    y = np.sin(2 * np.pi * f * t) * np.exp(-t / tau)
    y += 0.30 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t / (tau * 0.55))
    y += 0.10 * np.sin(2 * np.pi * 3.01 * f * t) * np.exp(-t / (tau * 0.30))
    y += 0.07 * np.sin(2 * np.pi * 5.4 * f * t) * np.exp(-t / 0.06)  # 튕기는 소리
    att = int(SR * 0.004)
    y[:att] *= np.linspace(0, 1, att)
    return y * vel


def render(events, total_sec):
    out = np.zeros(int(SR * (total_sec + 4)))
    for start, m, dur, vel in events:
        y = tine(m, dur, vel)
        i = int(start * SR)
        out[i:i + len(y)] += y[: len(out) - i]
    return out


def reverb(x, seconds=2.2, mix=0.22, seed=3):
    rng = np.random.default_rng(seed)
    n = int(SR * seconds)
    ir = rng.standard_normal(n) * np.exp(-np.arange(n) / (SR * seconds / 5))
    ir[: int(SR * 0.012)] = 0
    wet = fftconvolve(x, ir)[: len(x)]
    wet /= np.max(np.abs(wet)) + 1e-9
    return x / (np.max(np.abs(x)) + 1e-9) * (1 - mix) + wet * mix


def finish(mono, path, fade_in=1.5, fade_out=3.5, peak=0.32):
    left = reverb(mono, seed=3)
    right = reverb(mono, seed=11)
    st = np.stack([left, right], axis=1)
    st /= np.max(np.abs(st)) + 1e-9
    st *= peak
    fi, fo = int(SR * fade_in), int(SR * fade_out)
    st[:fi] *= np.linspace(0, 1, fi)[:, None]
    st[-fo:] *= np.linspace(1, 0, fo)[:, None]
    wavfile.write(path, SR, (st * 32767).astype(np.int16))
    return len(st) / SR


def seq(melody, beat, t0=0.0, vel=1.0, octave=0):
    """[(음이름 또는 None, 박 수)] → 이벤트"""
    ev, t = [], t0
    for name, beats in melody:
        if name:
            ev.append((t, midi(name) + 12 * octave, beats * beat, vel))
        t += beats * beat
    return ev, t


# ── 고요한 밤 (3/4, C장조) ─────────────────────────────────
def silent_night():
    beat = 60 / 66
    A = [('G4', 1.5), ('A4', .5), ('G4', 1), ('E4', 3)]
    B = [('A4', 2), ('A4', 1), ('C5', 1.5), ('B4', .5), ('A4', 1), ('G4', 1.5), ('A4', .5), ('G4', 1), ('E4', 3)]
    mel = (A + A + [('D5', 2), ('D5', 1), ('B4', 3), ('C5', 2), ('C5', 1), ('G4', 3)] + B + B +
           [('D5', 2), ('D5', 1), ('F5', 1.5), ('D5', .5), ('B4', 1), ('C5', 3), ('E5', 3),
            ('C5', 1), ('G4', 1), ('E4', 1), ('G4', 1.5), ('F4', .5), ('D4', 1), ('C4', 3), (None, 3)])
    chords = ['C', 'C', 'C', 'C', 'G', 'G', 'C', 'C', 'F', 'F', 'C', 'C', 'F', 'F', 'C', 'C',
              'G', 'G', 'C', 'C', 'C', 'G', 'C', 'C']
    tri = {'C': ('C3', 'G3', 'E4'), 'F': ('F3', 'A3', 'F4'), 'G': ('G2', 'D3', 'B3')}
    ev = []
    t = 0.0
    for rep in range(2):
        m, end = seq(mel, beat, t, vel=1.0, octave=1)  # 한 옥타브 위 — 오르골 음역
        ev += m
        for i, c in enumerate(chords):
            b0 = t + i * 3 * beat
            r, f5, th = tri[c]
            ev.append((b0, midi(r) + 12, 3 * beat, 0.42))
            ev.append((b0 + beat, midi(f5) + 12, 2 * beat, 0.26))
            ev.append((b0 + 2 * beat, midi(th) + 12, beat, 0.26))
        t = end
    return render(ev, t), t


# ── 징글벨 (4/4, C장조) ────────────────────────────────────
def jingle_bells():
    beat = 60 / 120
    verse = [('G4', 1), ('E5', 1), ('D5', 1), ('C5', 1), ('G4', 3), ('G4', .5), ('G4', .5),
             ('G4', 1), ('E5', 1), ('D5', 1), ('C5', 1), ('A4', 4),
             ('A4', 1), ('F5', 1), ('E5', 1), ('D5', 1), ('B4', 4),
             ('G5', 1), ('G5', 1), ('F5', 1), ('D5', 1), ('E5', 4),
             ('G4', 1), ('E5', 1), ('D5', 1), ('C5', 1), ('G4', 4),
             ('G4', 1), ('E5', 1), ('D5', 1), ('C5', 1), ('A4', 4),
             ('A4', 1), ('F5', 1), ('E5', 1), ('D5', 1), ('G5', 1), ('G5', 1), ('G5', 1), ('G5', 1),
             ('A5', 1), ('G5', 1), ('F5', 1), ('D5', 1), ('C5', 4)]
    verse_ch = ['C', 'C', 'C', 'F', 'F', 'G', 'G', 'C', 'C', 'C', 'C', 'F', 'F', 'G', 'G', 'C']
    ch1 = [('E5', 1), ('E5', 1), ('E5', 2), ('E5', 1), ('E5', 1), ('E5', 2),
           ('E5', 1), ('G5', 1), ('C5', 1.5), ('D5', .5), ('E5', 4),
           ('F5', 1), ('F5', 1), ('F5', 1.5), ('F5', .5), ('F5', 1), ('E5', 1), ('E5', 1), ('E5', .5), ('E5', .5)]
    chorus = (ch1 + [('E5', 1), ('D5', 1), ('D5', 1), ('E5', 1), ('D5', 2), ('G5', 2)] +
              ch1 + [('G5', 1), ('G5', 1), ('F5', 1), ('D5', 1), ('C5', 4)])
    chorus_ch = ['C', 'C', 'C', 'C', 'F', 'C', 'G', 'G', 'C', 'C', 'C', 'C', 'F', 'C', 'G', 'C']
    tri = {'C': ('C3', ('E4', 'G4')), 'F': ('F3', ('F4', 'A4')), 'G': ('G3', ('D4', 'B4'))}
    ev, bells = [], []
    t = 0.0
    # 다들 아는 「징글벨 징글벨」부터 시작합니다. (후렴 → 1절 → 후렴 → 후렴)
    for mel, chs in ((chorus, chorus_ch), (verse, verse_ch), (chorus, chorus_ch), (chorus, chorus_ch)):
        m, end = seq(mel, beat, t, vel=1.0, octave=0)
        ev += m
        for i, c in enumerate(chs):
            b0 = t + i * 4 * beat
            root, up = tri[c]
            for k in (0, 2):
                ev.append((b0 + k * beat, midi(root), beat, 0.40))
            for k in (1, 3):
                for u in up:
                    ev.append((b0 + k * beat, midi(u), beat * .8, 0.20))
            for k in range(4):
                bells.append(b0 + k * beat)
        t = end
    out = render(ev, t)
    # 썰매 방울 — 아주 작게
    rng = np.random.default_rng(5)
    n = int(SR * 0.16)
    env = np.exp(-np.arange(n) / (SR * 0.035))
    for b in bells:
        noise = rng.standard_normal(n)
        noise = np.diff(np.diff(noise, prepend=0), prepend=0)  # 높은 소리만
        ring = np.sin(2 * np.pi * 5200 * np.arange(n) / SR) + np.sin(2 * np.pi * 6900 * np.arange(n) / SR)
        y = (noise * 0.25 + ring * 0.5) * env * 0.045
        i = int(b * SR)
        out[i:i + n] += y
    return out, t


if __name__ == '__main__':
    a, ta = silent_night()
    print('silent', round(finish(a[: int(SR * (ta + 2))], 'silent.wav'), 1), 's')
    b, tb = jingle_bells()
    print('jingle', round(finish(b[: int(SR * (tb + 2.5))], 'jingle.wav', fade_in=0.4), 1), 's')
