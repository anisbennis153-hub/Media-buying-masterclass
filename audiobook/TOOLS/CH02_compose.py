"""Chapitre 2, édition française — composition du texte lu.

Source : public/content/lessons/MBM-C02-L0x.json (édition FR).
- p / bullet / numbered / callout → lus après nettoyage ;
- tableaux → restitués en phrases à partir de leurs cellules (TBL-03, TBL-04) ;
- schéma DIAG-02, légendes de figure, glossaire en colonnes, doublons OCR,
  questions de révision (L09) et quiz + corrigé (L10) → écartés, comme en arabe.
Découpe : ≤ 1450 caractères, sur frontières de phrase ; 10 unités visées.
"""
import json, io, re

LESSONS = '/home/user/platform/public/content/lessons'
OUT = '/home/user/audiobook/FR/TRANSCRIPTS/CH02'
MAX = 1450

DROP = {
    'MBM-C02-L03': list(range(19, 55)) + list(range(58, 78)) + list(range(94, 99))
                   + list(range(107, 125)) + [6],
    'MBM-C02-L04': list(range(0, 40)),
    'MBM-C02-L05': [0, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
    'MBM-C02-L06': [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
}
NUM = re.compile(r'Chapitre\s*\d+\s*:\s*Cartographie des spécialités de la publicité numérique')


def tidy(t):
    t = t.replace('\u00a0', ' ').replace('\u202f', ' ')
    t = re.sub(r'\s+', ' ', t).strip()
    t = NUM.sub(' ', t)
    t = re.sub(r'\s*\[\d+\]', '', t)
    t = re.sub(r'\[([^\]]{3,80})\]', r'\1 :', t)
    t = re.sub(r'\s+([,;:.?!])', r'\1', t)
    t = re.sub(r'^\d{1,2}\.\s+', '', t)
    t = re.sub(r'(?<=[.;:!?])\s+\d{1,2}\.\s+(?=[A-ZÀ-Ý«])', ' ', t)
    t = t.replace('au fli de', 'au fil de').replace('fxies', 'fixes').replace('fcihes', 'fiches')
    t = t.replace('fli de', 'fil de').replace('signifciations', 'significations')
    t = t.replace(' • ', '. ')
    t = re.sub(r'\s+', ' ', t).strip(' •')
    return t


def tbl03():
    """Six spécialités : tableau de synthèse, restitué en phrases (ligne par ligne)."""
    lignes = [
        ('Le Paid Social', 'Facebook, Instagram, TikTok, Snapchat et LinkedIn',
         'faible à moyenne, l’internaute navigue sans chercher',
         'le e-commerce, les produits visuels, la création de demande et le reciblage'),
        ('Le Paid Search', 'le haut des résultats de recherche, en particulier Google Search',
         'très élevée, l’internaute cherche activement une solution ou un produit',
         'les services locaux, les produits recherchés par leur nom et le B2B'),
        ('Le Display', 'des sites, des blogs et des applications partenaires',
         'faible', 'la notoriété étendue de marque et le reciblage des visiteurs du site'),
        ('La publicité vidéo', 'YouTube, en In-stream comme en Shorts, et les plateformes vidéo courtes',
         'faible à moyenne',
         'la démonstration visuelle, le storytelling, la construction de la confiance et de la demande'),
        ('L’affiliation', 'les canaux, les sites et les budgets des partenaires affiliés',
         'variable selon le canal de l’affilié',
         'étendre les ventes avec un coût indexé uniquement sur le résultat final'),
        ('Le programmatique', 'les grands éditeurs, la télévision connectée et les applications',
         'faible à moyenne', 'les gros budgets et les grandes marques'),
    ]
    out = ['Résumons les six spécialités, ligne par ligne.']
    for nom, emp, intent, usage in lignes:
        out.append(f'{nom} : diffusion sur {emp} ; intention d’achat {intent} ; cas d’usage optimal : {usage}.')
    return ' '.join(out)


def tbl04():
    """Comparaison Meta / Google / TikTok, rendue en deux blocs de trois critères."""
    criteres = [
        ('Nature de l’intention',
         'création de demande, c’est-à-dire la découverte au fil de la navigation',
         'capture de demande en Search et Shopping, plus création de demande sur YouTube et Demand Gen',
         'création de demande rapide, divertissement et découverte spontanée'),
        ('Atout technique majeur',
         'un algorithme de diffusion très mature, une forte intégration avec WhatsApp et les boutiques e-commerce, et un reciblage performant',
         'une présence au moment exact de la recherche active du produit ou du service, et une richesse multi-canale exceptionnelle',
         'une diffusion virale rapide, un format vidéo court authentique à fort engagement et un coût d’accès compétitif sur de nombreux marchés'),
        ('Nature créative',
         'des images fixes, des carrousels, des vidéos courtes de type Reels et des contenus produits par les utilisateurs',
         'des annonces textuelles responsives sur Search, des fiches produits Shopping et des vidéos sur YouTube et Demand Gen',
         'exclusivement de la vidéo verticale courte, au style spontané et natif ; les spots institutionnels échouent le plus souvent'),
        ('Vitesse de fatigue créative',
         'moyenne, elle nécessite un renouvellement régulier des visuels',
         'lente en Search textuel, car vous captez sans cesse de nouveaux internautes en recherche active',
         'très rapide, elle exige une cadence soutenue de nouvelles vidéos et de nouvelles accroches'),
        ('Tranches d’âge et audience',
         'très large, presque toutes les catégories d’âge et socioprofessionnelles, avec un poids décisif dans les achats familiaux',
         'universelle, car toutes les tranches d’âge utilisent Google Search et YouTube au quotidien',
         'historiquement centrée sur les jeunes adultes, mais elle s’élargit continuellement vers des publics plus matures'),
        ('Activités les plus adaptées au démarrage',
         'le e-commerce avec le mobilier, la mode, la beauté et les équipements, la restauration, les offres locales et les campagnes WhatsApp',
         'les services locaux et urgents comme le dépannage, la santé, le droit et l’immobilier, les logiciels B2B et les produits à volume de recherche établi',
         'les produits visuellement attractifs, la mode, les cosmétiques, les accessoires et les produits de résolution rapide de problème, démontrables en quinze secondes'),
    ]
    out = []
    for i, (crit, m, g, t) in enumerate(criteres):
        if i == 0:
            out.append('Comparons maintenant les trois plateformes, critère par critère.')
        if i == 3:
            out.append('###')          # séparateur : la comparaison occupe deux pistes
        out.append(f'{crit}. Sur Meta Ads : {m}. Sur Google Ads : {g}. Sur TikTok Ads : {t}.')
    return out


def collect():
    out = []
    for i in range(1, 9):
        lid = f'MBM-C02-L{i:02d}'
        d = json.load(io.open(f'{LESSONS}/{lid}.json', encoding='utf-8'))['fr']['blocks']
        drop = set(DROP.get(lid, []))
        for n, b in enumerate(d):
            if n in drop:
                continue
            t = b['type']
            if t in ('figure', 'table-caption', 'h3', 'divider', 'sources', 'label', 'answer-key'):
                continue
            if t == 'table':
                continue
            txt = tidy(b.get('text', ''))
            if not txt or len(txt) < 40:
                continue
            if re.search(r'[│┌└├─┐┘┬┴┼▼►◄]', txt):
                continue
            if re.search(r'résolution|Schéma textuel|Terme anglais|Équivalent français', txt):
                continue
            if re.match(r'^\d\.$', txt) or re.match(r'^[\d.\s]+$', txt):
                continue
            if re.search(r'[A-Za-zÀ-ÿ]{2}(?=[A-ZÀ-Ý][a-zà-ÿ])', txt) and len(re.findall(r'[a-zà-ÿ][A-ZÀ-Ý]', txt)) > 6:
                continue          # cellules collées : gérées par les tableaux restitués
            out.append((lid, txt))
        if lid == 'MBM-C02-L03':
            out.append((lid, tbl03()))
            for part in tbl04():
                out.append((lid, part))
    return out


def units():
    res, buf, chars = [], [], 0
    for lid, txt in collect():
        if txt == '###':
            res.append({'lesson': lid, 'text': ' '.join(buf)})
            buf, chars = [], 0
            continue
        if chars and chars + len(txt) > MAX:
            res.append({'lesson': lid, 'text': ' '.join(buf)})
            buf, chars = [], 0
        buf.append(txt)
        chars += len(txt) + 1
    if buf:
        res.append({'lesson': lid, 'text': ' '.join(buf)})
    return res


if __name__ == '__main__':
    import os
    os.makedirs(OUT, exist_ok=True)
    us = units()
    for n, u in enumerate(us, 1):
        u['p'] = f'CH02_P{n:03d}'
        io.open(f"{OUT}/{u['p']}.txt", 'w', encoding='utf-8').write(u['text'] + '\n')
    tot = sum(len(u['text']) for u in us)
    for u in us:
        print(f"{u['p']} {u['lesson']} {len(u['text']):5d} | {u['text'][:70]}…")
    print(f'\n{len(us)} unités, {tot} caractères, ~{tot/850:.1f} min')
