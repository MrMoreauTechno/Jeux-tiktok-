# Découpe les planches de personnages et les grilles de salles : python3 outils/planches.py <dossier des images d'origine>
import sys, glob, numpy as np
from PIL import Image, ImageEnhance
from scipy import ndimage as nd
f = lambda k: Image.open(glob.glob(sys.argv[1] + '/*' + k + '*')[0]).convert('RGB')
def planche(cle, noms, coupes=()): # noms : { nom: x du centre }, coupes : traits verticaux (x, y0, y1) entre deux personnages qui se touchent
    A = np.asarray(f(cle), np.float32); H, L = A.shape[:2]; bg = np.median(A[:30].reshape(-1, 3), 0); d = np.abs(A - bg).sum(2)
    lab, n = nd.label(d < 23); bord = np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]]); t = nd.sum(lab > 0, lab, range(n + 1))
    fond = np.isin(lab, bord[bord > 0]); serre, m = nd.label(d < 19); t = nd.sum(serre > 0, serre, range(m + 1)); fond |= (serre > 0) & (t[serre] > 140)
    q = ~fond
    for x, y0, y1 in coupes: q[y0:y1, x:x + 2] = False
    lab, n = nd.label(q)
    for nom, x in noms.items():
        col = lab[H // 4:H // 2, x - 30:x + 30]; i = np.bincount(col[col > 0]).argmax(); m = lab == i
        for j, z in enumerate(nd.find_objects(lab), 1): # petits morceaux détachés tout près (antennes, mèches)
            if j != i and z and (lab[z] == j).sum() > 40 and abs((z[1].start + z[1].stop) / 2 - x) < 130: m |= lab == j
        ys, xs = np.where(m); z = np.s_[max(0, ys.min() - 9):ys.max() + 9, max(0, xs.min() - 9):xs.max() + 9]; m = np.pad(m[z], 1)[1:-1, 1:-1]; a0 = A[z]
        fin = m & ~nd.binary_dilation(nd.binary_erosion(m, iterations=3), iterations=5); fin = nd.binary_opening(nd.binary_dilation(fin), iterations=1) & m & (d[z] > 90) # traits fins (antennes) : gardés tels quels
        al = nd.gaussian_filter((nd.binary_erosion(m, iterations=1) | fin).astype(np.float32), .8)
        idx = nd.distance_transform_edt(~nd.binary_erosion(m, iterations=3), return_distances=False, return_indices=True)
        rgb = np.where(fin[..., None], a0, a0[tuple(idx)]); ys, xs = np.where(al > .05)
        im = Image.fromarray(np.dstack([rgb, al * 255]).astype(np.uint8), 'RGBA').crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
        im.resize((round(im.width * 460 / im.height), 460), Image.LANCZOS).save(f'img/p-{nom}.webp', quality=82, method=6)
        b = im.crop((0, 0, im.width, round(im.height * .43))); a = np.asarray(b)[..., 3]; xs = np.where(a.max(0) > 10)[0]; b = b.crop((xs.min(), 0, xs.max() + 1, b.height))
        k = min(1, 500 / b.height); b.resize((round(b.width * k), round(b.height * k)), Image.LANCZOS).save(f'img/b-{nom}.webp', quality=82, method=6)
def grille(cle, salles): # chaque salle : x0, y0, x1, y1 du panneau
    im = f(cle)
    for nom, (x0, y0, x1, y1) in salles.items():
        p = im.crop((x0, y0, x1, y1)); w, h = p.size; W, H = 726, 440
        if w / h > 1.15: ch = round(w * H / W); y = round((h - ch) * .72); p = p.crop((0, y, w, y + ch)).resize((W, H), Image.LANCZOS); a = np.asarray(p, np.float32)
        else: # panneau étroit : légère mise au large, puis murs prolongés en miroir dans l'ombre
            haut = round(h * .15); p = p.crop((0, haut, w, round(h * .985))); l = round(p.width * H / p.height * 1.13); a = np.asarray(p.resize((l, H), Image.LANCZOS), np.float32)
            g = (W - l) // 2; a = np.pad(a, ((0, 0), (g, W - l - g), (0, 0)), mode='reflect'); x = np.arange(W); m = np.clip(np.minimum(x, W - 1 - x) / (g + 26), 0, 1) ** 1.3
            a = a * m[None, :, None] + np.array([20, 26, 38]) * (1 - m[None, :, None])
        a = (np.clip(a, 0, 255) / 255) ** .86; p = ImageEnhance.Color(Image.fromarray((a * 255).astype(np.uint8))).enhance(1.05); p.save(f'img/salle-{nom}.webp', quality=78, method=6)
planche('ux39x7', {'heros-1': 370})
planche('wpcliz', {'gardienne-1': 310, 'couturiere-1': 660, 'medecin-1': 1020}, [(503, 0, 760), (1187, 0, 1248)])
planche('fo421h', {'musicienne-1': 285, 'patissiere-1': 585, 'exploratrice-1': 920, 'bibliothecaire-1': 1525}, [(431, 0, 1248), (1078, 0, 1248)])
planche('k8pifn', {'astronome-1': 640, 'alchimiste-1': 1020})
planche('5wk146', {'apicultrice-1': 365, 'roboticienne-1': 705, 'agricultrice-2': 1045, 'mineuse-2': 1365}, [(541, 0, 1248), (875, 0, 1248), (1203, 0, 1248)])
grille('77dzw2', {'eleveuse': (16, 16, 727, 566), 'mecano': (748, 16, 1427, 566), 'herboriste': (16, 588, 727, 1134), 'cuisiniere': (748, 588, 1427, 1134)})
grille('tfud34', {'electricienne': (21, 22, 505, 574), 'gardienne': (532, 22, 1025, 574), 'couturiere': (1053, 22, 1549, 574), 'medecin': (21, 604, 505, 1128), 'apicultrice': (532, 604, 1025, 1128), 'musicienne': (1053, 604, 1549, 1128)})
grille('gj81qc', {'patissiere': (27, 27, 541, 567), 'exploratrice': (575, 27, 1080, 567), 'bibliothecaire': (1114, 27, 1598, 567), 'roboticienne': (27, 603, 541, 1123), 'astronome': (575, 603, 1080, 1123), 'alchimiste': (1114, 603, 1598, 1123)})
