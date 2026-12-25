# Fabrique les matières répétables (roche, béton) à partir des salles peintes : python3 outils/matieres.py <dossier des images d'origine>
import sys, glob
import numpy as np
from PIL import Image
from scipy import ndimage as nd
def source(cle): return np.asarray(Image.open(glob.glob(sys.argv[1] + '/*' + cle + '*')[0]).convert('RGB'), np.float32)
def matiere(im, zones, cote, taille, teinte, contraste, graine):
    h = np.random.default_rng(graine); L, H = taille
    somme = np.zeros((H, L, 3), np.float32); poids = np.zeros((H, L, 1), np.float32)
    g = np.minimum(np.arange(cote) + 1, cote - np.arange(cote)) / (cote / 2); m = np.minimum.outer(g, g)
    pas = cote * .62
    for j in range(round(H / pas) + 1):
        for i in range(round(L / pas) + 1):
            x0, y0, x1, y1 = zones[h.integers(len(zones))]; x = h.integers(x0, x1 - cote + 1); y = h.integers(y0, y1 - cote + 1)
            b = im[y:y + cote, x:x + cote]; lum = b.mean(2, keepdims=True); b = b - nd.gaussian_filter(b, (cote / 4, cote / 4, 0)); b = b / (b.std() + 4) * 22
            if h.random() < .5: b = b[:, ::-1]
            w = (np.clip(m + nd.gaussian_filter(h.random((cote, cote)), 5) * 2 - 1, 0, 1) ** 5 + 1e-6)[..., None] # bords irréguliers
            yy = (int(j * pas + h.integers(-9, 9)) + np.arange(cote)) % H; xx = (int(i * pas + h.integers(-9, 9)) + np.arange(cote)) % L
            somme[np.ix_(yy, xx)] += b * w; poids[np.ix_(yy, xx)] += w
    t = somme / poids; gros = nd.gaussian_filter(h.standard_normal((H, L)), 45, mode='wrap'); gros = gros / gros.std() * 5
    return Image.fromarray(np.clip(np.array(teinte) + t * contraste + gros[..., None], 0, 255).astype(np.uint8))
matiere(source('pan0u0'), [(0, 0, 135, 560), (1150, 60, 1280, 700)], 118, (512, 464), (62, 58, 74), 1.0, 4).save('img/m-roche.webp', quality=72, method=6)
matiere(source('5qnxc2'), [(20, 250, 190, 560), (1080, 330, 1270, 560)], 150, (512, 256), (128, 128, 128), 1.1, 2).convert('L').convert('RGB').save('img/m-beton.webp', quality=70, method=6)
