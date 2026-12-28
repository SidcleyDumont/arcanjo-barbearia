"""Separa a logo reconstruída em camadas transparentes e isola a luz original do vídeo.
Uso: python camadas.py <video> <pasta-da-reconstrucao> <saida> <ffmpeg>"""
import sys, cv2, json, subprocess, numpy as np
video, rec, saida, ff = sys.argv[1:5]
def escreve(cam, im, op=[]):  # cv2.imwrite falha em pastas com acento no Windows
    ok, b = cv2.imencode(cam[cam.rfind('.'):], im.astype(np.uint8), op); open(cam, 'wb').write(b.tobytes())
I = cv2.imread(rec + '/limpa.png').astype(np.float32); H, W = I.shape[:2]
mx = I.max(2)
fundo = cv2.GaussianBlur(cv2.erode(cv2.resize(I, None, fx=.25, fy=.25), np.ones((25, 25))), (0, 0), 20); fundo = cv2.resize(fundo, (W, H))
a = np.clip((mx - 40) / 46, 0, 1); a = a * a * (3 - 2 * a)
# limites horizontais de cada parte: fora deles só há borda do vídeo e reflexo
for y0, y1, x0, x1 in ((0, 342, 330, 1466), (342, 656, 157, 1642), (656, 1062, 200, 1598), (1062, 1300, 206, 1612)):
    t0, t1 = int(y0 * 1.2 + .17 * H), int(y1 * 1.2 + .17 * H); a[t0:t1, :x0] = 0; a[t0:t1, x1:] = 0
# reflexo da borda do vídeo ao lado do "O": fora da elipse da letra não há arte
yy, xx = np.mgrid[0:H, 0:W]; vx, vy = xx / 1.2, (yy - .17 * H) / 1.2
a[(vy > 512) & (vy < 656) & (vx > 1267) & (((vx - 1267) / 101) ** 2 + ((vy - 497) / 143) ** 2 > 1)] = 0
# brilho arroxeado do fundo entre as pontas da coroa
a[(vy < 342) & (I[..., 0] > I[..., 1] * .92) & (mx < 135)] = 0
# componentes: tira poeira, bordas do vídeo e reflexos soltos
n, lab, st, ce = cv2.connectedComponentsWithStats((a > .35).astype(np.uint8), connectivity=8)
Y = lambda v: int(v * 1.2 + .17 * H)  # coordenadas medidas na folha de conferência (1500 px)
grupo = np.zeros(n, np.uint8)
for i in range(1, n):
    x, y, w, h, area = st[i]; cy = ce[i][1]
    if area < 60 or x < 150 or x + w > 1652 or y < Y(5) or y + h > Y(1275): continue
    grupo[i] = 1 if cy < Y(342) else 2 if cy < Y(600) else 3 if cy < Y(1060) else 4
val = grupo[lab]; dist, viz = cv2.distanceTransformWithLabels((val == 0).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
mapa = np.zeros(viz.max() + 1, np.uint8); mapa[viz[val > 0]] = val[val > 0]; g = mapa[viz]
a[dist > 5] = 0
# partes escuras de dentro da coroa e do poste são da arte: preenche
for k, cx in ((1, None), (3, 'poste')):
    m = ((a > .5) & (g == k)).astype(np.uint8)
    nn, l2, s2, _ = cv2.connectedComponentsWithStats(m); 
    for i in range(1, nn):
        x, y, w, h, ar = s2[i]
        if (k == 1 and ar > 20000) or (k == 3 and h > 200 and w < 160):
            c, _ = cv2.findContours(cv2.morphologyEx((l2 == i).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9))), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
            f = np.zeros((H, W), np.uint8); cv2.drawContours(f, c, -1, 255, -1); a = np.maximum(a, cv2.GaussianBlur(f, (0, 0), .8).astype(np.float32) / 255 * (f > 0)); g[f > 0] = k
A = a[..., None]; C = np.clip((I - (1 - A) * fundo) / np.maximum(A, .05), 0, 255); C[a < .02] = 0
teste = C * A + fundo * (1 - A); dentro = a > .5
print('diferença média da logo recomposta sobre o fundo original:', round(float(np.abs(teste - I)[dentro].mean()), 2), 'de 255')
def caixa(m): ys, xs = np.where(m); return xs.min() - 6, ys.min() - 6, xs.max() + 7, ys.max() + 7
X0, Y0, X1, Y1 = caixa((a > .1) & (g > 0) & (g < 4)); LW, LH = X1 - X0, Y1 - Y0; info = {'largura': int(LW), 'altura': int(LH)}
def grava(nome, ks, larg):
    m = np.isin(g, ks); x0, y0, x1, y1 = caixa((a > .1) & m)
    im = np.dstack([C, a * m * 255])[y0:y1, x0:x1].clip(0, 255).astype(np.uint8)
    # reduz com alfa pré-multiplicado para não criar halo
    e = larg / (x1 - x0)
    if e < 1:
        p = im.astype(np.float32); p[..., :3] *= p[..., 3:] / 255; p = cv2.resize(p, None, fx=e, fy=e, interpolation=cv2.INTER_AREA); p[..., :3] /= np.maximum(p[..., 3:] / 255, 1e-3); im = p.clip(0, 255).astype(np.uint8)
    escreve(f'{saida}/{nome}.webp', im, [cv2.IMWRITE_WEBP_QUALITY, 82])
    info[nome] = dict(l=round((x0 - X0) / LW * 100, 3), t=round((y0 - Y0) / LH * 100, 3), w=round((x1 - x0) / LW * 100, 3), px=[int(im.shape[1]), int(im.shape[0])])
grava('coroa', [1], 660); grava('nome', [2], 1080); grava('oficio', [3], 820); grava('slogan', [4], 800)
grava('logo', [1, 2, 3], 1000); grava('logo-p', [1, 2, 3], 640); grava('topo', [1, 2], 420)
# coroa sozinha, sem os ornamentos laterais
n3, l3, s3, _ = cv2.connectedComponentsWithStats(((a > .3) & (g == 1)).astype(np.uint8)); i = 1 + s3[1:, 4].argmax(); x, y, w, h, _ = s3[i]
mk = cv2.dilate((l3 == i).astype(np.uint8), np.ones((5, 5))); im = np.dstack([C, a * mk * 255])[y - 6:y + h + 6, x - 6:x + w + 6].clip(0, 255).astype(np.uint8)
escreve(saida + '/coroa-so.webp', cv2.resize(im, None, fx=.6, fy=.6, interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 82])
lado = max(im.shape[:2]) + 60; fv = np.full((lado, lado, 3), (8, 10, 11), np.float32); oy, ox = (lado - im.shape[0]) // 2, (lado - im.shape[1]) // 2; al = im[..., 3:] / 255
fv[oy:oy + im.shape[0], ox:ox + im.shape[1]] = im[..., :3] * al + fv[oy:oy + im.shape[0], ox:ox + im.shape[1]] * (1 - al)
for t, nm in ((48, 'favicon'), (180, 'apple-touch-icon')): escreve(f'{saida}/{nm}.png', cv2.resize(fv, (t, t), interpolation=cv2.INTER_AREA))
# luz: quadro alinhado menos logo limpa
z = np.load(rec + '/alinhamento.npz'); idx = list(z['idx']); q = {}; cap = cv2.VideoCapture(video); k = 0
while True:
    ok, f = cap.read()
    if not ok: break
    q[k] = f; k += 1
fx0, fy0, fw, fh = X0 - (1800 - LW) // 2 if False else 0, 300, 1800, 1800; e = 1 / 3
S = np.diag([e, e, 1.]) @ np.array([[1, 0, -fx0], [0, 1, -fy0], [0, 0, 1.]]); R = cv2.warpAffine(I, S[:2], (600, 600), flags=cv2.INTER_AREA)
info['luz'] = dict(l=round((fx0 - X0) / LW * 100, 3), t=round((fy0 - Y0) / LH * 100, 3), w=round(fw / LW * 100, 3))
# sob a arte, a diferença entre quadros deixa contornos fantasmas: ali a luz é refeita pelo brilho vizinho
arte = cv2.dilate((cv2.warpAffine((a * 255).astype(np.uint8), S[:2], (600, 600), flags=cv2.INTER_AREA) > 12).astype(np.uint8), np.ones((7, 7)))
fora = 1 - arte.astype(np.float32); borra = lambda m: cv2.GaussianBlur(m, (0, 0), 9); peso = np.maximum(borra(fora), .02)[..., None]
sobre = cv2.GaussianBlur(arte.astype(np.float32), (0, 0), 1.2)[..., None]
def luz(nome, i0, i1):
    p = subprocess.Popen([ff, '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', '600x600', '-r', '24', '-i', '-', '-c:v', 'libx264', '-crf', '25', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', f'{saida}/{nome}.mp4'], stdin=subprocess.PIPE)
    for j in range(i0, i1):
        c = min(idx, key=lambda v: abs(v - j)); M = (S @ np.vstack([z['A'][idx.index(c)], [0, 0, 1]]))[:2]
        f = cv2.warpAffine(q[j], M, (600, 600), flags=cv2.INTER_CUBIC).astype(np.float32); v = cv2.warpAffine(np.ones(q[j].shape[:2], np.float32), M, (600, 600))
        v[:, :1] = v[:, -1:] = 0; v[:1] = v[-1:] = 0
        pena = np.clip(cv2.distanceTransform((v > .99).astype(np.uint8), cv2.DIST_L2, 5) / 46, 0, 1)
        d = np.clip(f - R - 24, 0, 255) * 1.12; d = d * (1 - sobre) + borra(d * fora[..., None]) / peso * sobre * .8; t = min(1, (j - i0) / 6, (i1 - 1 - j) / 10)
        p.stdin.write((d * pena[..., None] * t).clip(0, 255).astype(np.uint8).tobytes())
    p.stdin.close(); p.wait()
luz('luz-passagem', 30, 88); luz('luz-anel', 134, 224)
json.dump(info, open(saida + '/medidas.json', 'w'), indent=1); print(json.dumps(info))
