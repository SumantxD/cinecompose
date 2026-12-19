import subprocess, array, sys
def env(f, hp=300):
    r = subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','2000','-af',f'highpass=f={hp},lowpass=f=3500','-f','s16le','-'],capture_output=True).stdout
    a = array.array('h', r); h = 20
    return [sum(abs(v) for v in a[i:i+h]) for i in range(0, len(a)-h, h)]
A, B = env(sys.argv[1]), env(sys.argv[2])
for t in (3, 20, 50, 80):
    s0 = int(t*100); w = B[s0:s0+600]; best = (-9, 0)
    for lag in range(-800, 801, 2):
        seg = A[s0+lag:s0+lag+600]
        if len(seg) < 600 or s0+lag < 0: continue
        ma, mb = sum(seg)/600, sum(w)/600
        num = sum((x-ma)*(y-mb) for x, y in zip(seg, w)); den = (sum((x-ma)**2 for x in seg)*sum((y-mb)**2 for y in w))**.5 + 1e-9
        if num/den > best[0]: best = (num/den, lag)
    print(f'{t}s: export is {best[1]*10:+d} ms vs voice (corr {best[0]:.2f})')
