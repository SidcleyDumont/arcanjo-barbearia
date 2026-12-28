"""Reconstrói a logo oficial a partir do vídeo: alinha os quadros, tira a mediana e grava a imagem limpa.
Uso: uv run --no-project --with opencv-python-headless --with numpy python reconstruir.py <video> <pasta-saida>"""
import sys, os, time, cv2, numpy as np
from concurrent.futures import ThreadPoolExecutor
cv2.setNumThreads(1); nf = max(2, min(6, (os.cpu_count() or 4) - 1)); fios = ThreadPoolExecutor(nf)
video, saida = sys.argv[1], sys.argv[2]; t0 = time.time()
diz = lambda *a: print(f'{time.time() - t0:5.1f}s', *a, flush=True)
cap = cv2.VideoCapture(video); q = []
while True:
    ok, f = cap.read()
    if not ok: break
    q.append(f)
H, W = q[0].shape[:2]; E3 = 3; M = 60; REF = 120
diz(len(q), 'quadros', W, H, 'fios', nf)
masc = np.zeros((H, W), np.uint8); masc[150:660] = 255
def pts(f): return cv2.SIFT_create(700, contrastThreshold=0.03).detectAndCompute(cv2.cvtColor(f, cv2.COLOR_BGR2GRAY), masc)
kr, dr = pts(q[REF])
def casar(i):
    k, d = pts(q[i]); m = [a for a, b in cv2.BFMatcher().knnMatch(d, dr, k=2) if a.distance < .72 * b.distance]
    if len(m) < 25: return i, None, 0
    A, inl = cv2.estimateAffinePartial2D(np.float32([k[x.queryIdx].pt for x in m]), np.float32([kr[x.trainIdx].pt for x in m]), ransacReprojThreshold=.8)
    return i, A, 0 if inl is None else int(inl.sum())
al = {i: (A, n) for i, A, n in fios.map(casar, range(30, 236)) if A is not None and n >= 25}
esc = [float(np.hypot(A[0, 0], A[1, 0])) for A, _ in al.values()]
diz('alinhados', len(al), 'escala', round(min(esc), 3), round(max(esc), 3))
T = np.float32([[E3, 0, M * E3], [0, E3, 0], [0, 0, 1]]); D = ((W + 2 * M) * E3, H * E3)
proj = lambda i: (T @ np.vstack([al[i][0], [0, 0, 1]]))[:2]
np.savez(saida + '/alinhamento.npz', idx=np.array(sorted(al)), A=np.array([proj(i) for i in sorted(al)]))
usar = sorted(al, key=lambda i: -al[i][1])[:48]
out = np.zeros((D[1], D[0], 3), np.uint8); B = 60
def faixa(y):
    F = np.empty((len(usar), B, D[0], 3), np.uint8); V = np.empty((len(usar), B, D[0]), bool)
    for n, i in enumerate(usar):
        A = proj(i).copy(); A[1, 2] -= y
        F[n] = cv2.warpAffine(q[i], A, (D[0], B), flags=cv2.INTER_CUBIC)
        V[n] = cv2.warpAffine(np.full((H, W), 255, np.uint8), A, (D[0], B), flags=cv2.INTER_NEAREST) > 0
    F[~V] = 255; F.sort(axis=0)  # inválidos vão para o fim
    k = (V.sum(0) * .42).astype(int).clip(0, len(usar) - 1)
    r = np.take_along_axis(F, k[None, :, :, None].repeat(3, 3), 0)[0]; r[V.sum(0) == 0] = 0; out[y:y + B] = r
list(fios.map(faixa, range(240, 2160, B)))
cv2.imwrite(saida + '/limpa.png', out)
cv2.imwrite(saida + '/um-quadro.png', cv2.warpAffine(q[REF], T[:2], D, flags=cv2.INTER_CUBIC)); diz('pronto')
