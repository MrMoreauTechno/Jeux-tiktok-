# Louve mineuse au visage humain, montée à partir de deux personnages de la même planche : python3 outils/mineuse.py <dossier des bustes d'origine>
import sys, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
lire = lambda f: np.asarray(Image.open(f).convert('RGBA'), np.float32).copy()
M = lire(sys.argv[1] + '/b-mineuse-1.webp'); T = lire(sys.argv[1] + '/b-mecano-1.webp'); H, L = M.shape[:2]
Y, X = np.mgrid[:H, :L]; DX, DY = -15, 40
sat = M[..., :3].max(2) - M[..., :3].min(2)
# casque et oreilles
casque = (Y < 118 + 12 * np.sqrt(np.clip(1 - ((X - 153) / 95) ** 2, 0, 1))) & (M[..., 3] > 0)
casque &= ~((Y > 108) & (sat < 60))
# corps, sans la fourrure ni l'ancien cou
corps = (Y > 215) & (M[..., 3] > 0); gris = nd.binary_opening((sat < 46) & (Y < 262), iterations=1); corps &= ~nd.binary_dilation(gris, iterations=3)
corps &= ~((Y < 225) & (M[..., 0] < M[..., 1] + 60))
lab, n = nd.label(corps); t = nd.sum(corps, lab, range(n + 1)); t[0] = 0; corps = lab == t.argmax()
# tête : cheveux, visage et cou de l'autre personnage
tete = np.zeros_like(M); h, l = T.shape[:2]
ys, xs = np.mgrid[:h, :l]; ok = (ys + DY < H) & (xs + DX >= 0) & (xs + DX < L); tete[ys[ok] + DY, xs[ok] + DX] = T[ok]
R, G, B = tete[..., 0], tete[..., 1], tete[..., 2]
orange = (R > 150) & (R - B > 95) & (Y > 210); tete[..., 3] *= ~orange & (Y < 243) & (abs(X - 153) < 84)
yeux = ((abs(X - 122) < 20) | (abs(X - 183) < 20)) & (Y > 128) & (Y < 162)
bouche = (abs(X - 153) < 42) & (Y > 162) & (Y < 215)
lum = tete[..., :3].mean(2); cou = (abs(X - 153) < 29) & (Y > 200)
cheveux = np.clip((95 - lum) / 35, 0, 1) * ~yeux * ~bouche * ~cou * (Y > 95)
clair = np.clip(lum * 1.55 + 62, 0, 190)[..., None] * np.array([.96, .98, 1.08]); tete[..., :3] = tete[..., :3] * (1 - cheveux[..., None]) + clair * cheveux[..., None]
cote = (abs(X - 153) > 29) & (abs(X - 153) < 55) & (Y > 185) & (lum < 60); tete[cote, :3] = np.array([84, 86, 100]) + (lum[cote] * .5)[:, None] # cheveux derrière le cou
mauvais = (abs(X - 153) < 27) & (Y > 209); tete[mauvais, :3] = (np.array([236, 184, 150]) * (.8 + .2 * np.clip((Y - 209) / 26, 0, 1))[..., None])[mauvais]; tete[mauvais, 3] = 255 # cou refait en peau
bord = (abs(X - 153) >= 27) & (Y > 216); tete[bord, 3] = 0
vert = (G > R + 4) & (Y > 95) & ~yeux; tete[vert, :3] = lum[vert][:, None] * .8
iris = yeux & (lum > 45) & (lum < 125) & (R > B + 8); tete[iris, :3] = np.clip(tete[iris, :3] * [1.5, 1.25, .7], 0, 255)
def pose(bas, haut, m):
    a = nd.gaussian_filter(m.astype(np.float32), .7) * haut[..., 3] / 255; a = a[..., None]; A = bas[..., 3:] / 255; s = a + A * (1 - a)
    bas[..., :3] = np.where(s > 0, (haut[..., :3] * a + bas[..., :3] * A * (1 - a)) / np.maximum(s, 1e-4), 0); bas[..., 3:] = s * 255
S = np.zeros_like(M); pose(S, tete, tete[..., 3] > 0)
ombre = np.clip(1 - (Y - 126) / 16, 0, 1) * .4 * (Y > 110); S[..., :3] *= 1 - ombre[..., None] # ombre du casque
pose(S, M, corps); pose(S, M, casque)
buste = Image.fromarray(S.clip(0, 255).astype(np.uint8)); buste.save('img/b-mineuse-1.webp', quality=82, method=6)
# reporte la tête sur le personnage entier : échelle et position retrouvées par comparaison
P = lire(sys.argv[1] + '/p-mineuse-1.webp'); best = (9e9,)
for e in np.arange(.36, .56, .004):
    b = np.asarray(Image.fromarray(M.astype(np.uint8)).resize((round(L * e), round(H * e)), Image.LANCZOS), np.float32); k = round(118 * e)
    for x in range(-6, 14):
        x0, x1 = max(0, x), min(P.shape[1], x + b.shape[1]); q = b[:k, x0 - x:x1 - x]; d = np.abs(P[:k, x0:x1] * (P[:k, x0:x1, 3:] / 255) - q * (q[..., 3:] / 255)).mean()
        if d < best[0]: best = (d, e, x)
d, e, x = best; print('ecart', round(float(d), 1), 'echelle', round(float(e), 3), 'x', x)
r = np.asarray(buste.resize((round(L * e), round(H * e)), Image.LANCZOS), np.float32); k = round(262 * e); x0, x1 = max(0, x), min(P.shape[1], x + r.shape[1])
P[:k] = 0; P[:k, x0:x1] = r[:k, x0 - x:x1 - x]
Image.fromarray(P.clip(0, 255).astype(np.uint8)).save('img/p-mineuse-1.webp', quality=84, method=6)
