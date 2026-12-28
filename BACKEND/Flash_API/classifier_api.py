"""
API Flask  Classification TF-IDF Multilingue (FR + AR)
Port    : 5001

"""

#fard marra AI et routes 


# request haki t5alik ta9ra corps de la requete http 
#jsonify t5alik traja3 response en json
#cors cross origin (lel frontend w backend ykhdmo 3la ports différents)
from flask import Flask, request, jsonify 
from flask_cors import CORS
import pandas as pd

#hodha zoz lel nettoyage de texte ( bsh tna7i tout ce qui est virgule majisucule..accent)
import re
import unicodedata

#bsh yasna3 vecteurs tfidf( transforme les textes en valeurs numériques)
from sklearn.feature_extraction.text import TfidfVectorizer
#mesure proximité angulaire entre 2 vecteurs (eli bsh ycompari ao m3a profils de secteurs)
from sklearn.metrics.pairwise import cosine_similarity
from pymongo import MongoClient, UpdateOne
#bsh ncoverti id mongidb
from bson import ObjectId
from datetime import datetime
#traduction automatique
from deep_translator import GoogleTranslator
#hodha nstha9hom fy python bsh importi ...
import os
from concurrent.futures import ThreadPoolExecutor
import threading


#initialisation Flask
app = Flask(__name__)
CORS(app)

# CONFIGURATION

MONGO_URI  = "mongodb+srv://baccarhanine_db_user:vXCwemP0y83fLcNB@cluster0.qezichc.mongodb.net/"
EXCEL_PATH = os.path.join(os.path.dirname(__file__), "Secteurs_Classification_Enrichi.xlsx")
SEUIL_HAUT = 0.10
SEUIL_BAS  = 0.04


# DICTIONNAIRES (depuis fichier mta3iiii )
#google translator peut mal traduire les termes techniques 
#amalna dict technique bsh remplace termes arabes métiers par leur equivalent francais
DICT_TECHNIQUE = {
    "طلب عروض لتوريد"    : "fourniture",
    "طلب عروض لأشغال"    : "travaux",
    "طلب عروض"           : "appel offres",
    "مناقصة"             : "appel offres",
    "توريد"              : "fourniture",
    "أشغال"              : "travaux",
    "خدمات"              : "services",
    "اقتناء"             : "acquisition",
    "تركيب"              : "installation",
    "صيانة"              : "maintenance entretien",
    "معدات المعلوماتية"  : "materiel informatique equipements",
    "معدات الشبكة"       : "equipements reseau telecommunications",
    "الشبكة والاتصالات"  : "reseau telecommunications",
    "تكنولوجيا المعلومات": "technologies information informatique",
    "حواسيب"             : "ordinateurs informatique",
    "خوادم"              : "serveurs informatique",
    "برمجيات"            : "logiciels informatique",
    "شبكة"               : "reseau",
    "اتصالات"            : "telecommunications reseau",
    "أشغال البناء"       : "travaux construction batiment",
    "أشغال الطرق"        : "travaux voirie routes travaux publics",
    "بنية التحتية"       : "infrastructure travaux publics",
    "بناء"               : "construction batiment",
    "تهيئة"              : "amenagement travaux",
    "طرق"                : "routes voirie travaux publics",
    "جسور"               : "ponts ouvrages travaux publics",
    "هياكل"              : "structures batiment",
    "أجهزة المستشفيات"   : "equipements hopitaux medicaux sante",
    "أجهزة مستشفى"       : "equipements hopital medical sante",
    "مستلزمات طبية"      : "fournitures medicales sante",
    "معدات طبية"         : "equipements medicaux sante hopital",
    "أدوية"              : "medicaments pharmacie sante",
    "الصحة"              : "sante medical",
    "الألواح الشمسية"    : "panneaux solaires photovoltaiques",
    "ألواح شمسية"        : "panneaux solaires photovoltaiques",
    "الطاقة الشمسية"     : "energie solaire photovoltaique",
    "طاقة شمسية"         : "energie solaire photovoltaique",
    "كهرباء شمسية"       : "electricite solaire photovoltaique",
    "السيارات والمركبات" : "vehicules automobiles transport",
    "سيارات"             : "vehicules automobiles",
    "مركبات"             : "vehicules automobiles transport",
    "شاحنات"             : "camions vehicules utilitaires",
    "التنظيف والحراسة"   : "nettoyage gardiennage",
    "خدمات النظافة"      : "services nettoyage gardiennage",
    "التنظيف"            : "nettoyage entretien",
    "حراسة"              : "gardiennage securite",
    "نظافة"              : "nettoyage proprete",
    "التدقيق المحاسبي"   : "audit comptable expertise",
    "الاستشارة"          : "conseil assistance expertise",
    "استشارة"            : "conseil expertise",
    "تدقيق"              : "audit verification",
    "تكوين"              : "formation",
    "أثاث مكتبي"         : "mobilier bureau",
    "قرطاسية"            : "papeterie fournitures bureau",
}

#corrige les traductions automatique de google translate 
CORRECTIONS_FR = {
    "équipements de réseaux et de communications" : "equipements reseau telecommunications",
    "réseaux et de communications"                : "reseau telecommunications",
    "réseau et de télécommunications"             : "reseau telecommunications",
    "matériel médical"                            : "equipements medicaux sante",
    "appareils hospitaliers"                      : "equipements hopital medical",
    "médicaments"                                 : "medicaments sante pharmacie",
    "fournitures médicales"                       : "fournitures medicales sante",
    "travaux routiers"                            : "travaux voirie routes travaux publics",
    "infrastructures"                             : "infrastructure travaux publics",
    "matériel informatique"                       : "materiel informatique equipements",
    "ordinateurs"                                 : "ordinateurs informatique materiel",
    "voitures et de véhicules"                    : "vehicules automobiles transport",
    "voitures"                                    : "vehicules automobiles",
    "jardinage"                                   : "nettoyage entretien",
    "nettoyage et de gardiennage"                 : "nettoyage gardiennage services",
    "conseil en comptabilité"                     : "audit conseil expertise comptable",
    "panneaux solaires"                           : "panneaux solaires photovoltaiques",
    "énergie solaire"                             : "energie solaire photovoltaique",
    "equipements et fournitures pour batiment"    : "travaux voirie routes travaux publics",
}


# FONCTIONS 
#awal haja clean text andha 4 role principaux :
#1. tna7i les majuscules, les accents, les caractères spéciaux, les liens, les emails, les chiffres isolés,hta espaces bl strip 

def clean_text(text):
    #passage en miniscule ( text.lower())
    if not text or not isinstance(text, str): return ""
    text = text.lower()
    #suppression url /email  accents ponctuation espaces .
    text = re.sub(r'http\S+|www\.\S+|\S+@\S+', ' ', text)
    result = []
    for char in text:
        code = ord(char)
        if 0x0600 <= code <= 0x06FF:
            result.append(char)
        else:
            normalized = unicodedata.normalize('NFD', char)
            result.append(''.join(c for c in normalized
                                  if unicodedata.category(c) != 'Mn'))
    text = ''.join(result)
    text = re.sub(r'\b\d+\b', ' ', text)
    text = re.sub(r'[^\w\s\u0600-\u06FF]', ' ', text)
    return re.sub(r'\s+', ' ', text).strip()



# 2 traduction  bsh namlou remplacer termes arabes gbal traduction
def pre_traduire(texte):
    for terme_ar, terme_fr in DICT_TECHNIQUE.items():
        texte = texte.replace(terme_ar, terme_fr)
    return texte

#3 post correction (pour améliorer les traductions automatiques)
#baeed tradutcion corrigou les erreurs de tradutcion si existe 
def post_corriger(texte):
    t = texte.lower()
    for faux, correct in CORRECTIONS_FR.items():
        t = t.replace(faux.lower(), correct)
    return t


# 4. Traduction améliorée (détection arabe + pré/post-traitement)
# texte arabe baeed pretradction baeed google translate baeed post correction
def traduire_ameliore(texte):
    arabe = re.search(r'[\u0600-\u06FF]', str(texte))
    if not arabe:
        return texte, 'fr'
    texte_pre = pre_traduire(str(texte))
    try:
        traduit = GoogleTranslator(source='auto', target='fr').translate(texte_pre)
    except:
        traduit = texte_pre
    traduit = post_corriger(traduit)
    return traduit, 'ar'

# 5. Classification d'un texte libre (bel route mta3iii) fonction principale 
def classifier_texte(texte):
    #evitii erreurs 
    if not texte or len(str(texte).strip()) < 3:
        return {'secteur': 'Non classifié', 'sous_secteur': 'Non classifié',
                'score': 0.0, 'confiance': 'nulle', 'langue': 'fr'}
    #traduction 
    texte_fr, langue = traduire_ameliore(str(texte))
    # nettoyage 
    texte_clean      = clean_text(texte_fr)
    if len(texte_clean) < 3:
        return {'secteur': 'Non classifié', 'sous_secteur': 'Non classifié',
                'score': 0.0, 'confiance': 'nulle', 'langue': langue}
    # twa vectorisation aham partie eli texte ywali vecteur mathématique 
    vec    = vectorizer.transform([texte_clean])
    #similarité consnus compare texte avec toute les profils secteurs 
    scores = cosine_similarity(vec, profile_matrix).flatten()
    idx    = scores.argmax()
    score  = float(scores[idx])
    row    = df_profils.iloc[idx]
    #determination confiance (niveau confiance automatique )
    if score >= SEUIL_HAUT  : confiance = 'haute'
    elif score >= SEUIL_BAS : confiance = 'moyenne'
    elif score > 0          : confiance = 'faible'
    else                    : confiance = 'nulle'
    return {
        'secteur'     : row['secteur'],
        'sous_secteur': row['sous_secteur'],
        'score'       : round(score, 4),
        'confiance'   : confiance,
        'langue'      : langue
    }


# CHARGEMENT MODÈLE AU DÉMARRAGE

def charger_modele():
    print(" Chargement du modèle TF-IDF...")
    df_excel = pd.read_excel(EXCEL_PATH, sheet_name='Secteurs & Sous-Secteurs')

    structure = {}
    termes_ar = {}
    current   = None
   #notna verifi msh vide / strip transformi le valeur en texte w tna7i les espaces avant apres
   #current verifi variable contient une valeur valide 
   #appen ajout element dans une liste 
    for _, row in df_excel.iterrows():
        sec   = row['SECTEUR GÉNÉRAL']
        sous  = row['SOUS-SECTEUR']
        arabe = row.get('TERMES ARABES', '')
        if pd.notna(sec) and str(sec).strip():
            current = str(sec).strip()
            structure[current] = []
            if pd.notna(arabe) and str(arabe).strip():
                termes_ar[current] = str(arabe).strip()
        if pd.notna(sous) and str(sous).strip() and current:
            structure[current].append(str(sous).strip())


   #création profils "profil_clean" pour chaque combinaison secteur + sous-secteur + termes arabes (si existants)
    profils = []
    for sec, sous_list in structure.items():
        sec_clean = clean_text(sec)
        ar        = clean_text(termes_ar.get(sec, ''))
        for sous in sous_list:
            profils.append({
                'secteur'     : sec,
                'sous_secteur': sous,
                #sec clean martin bsh taty plus de poids au secteur génerale (technique d'augmentation tf idf )
                'profil_clean': f"{clean_text(sous)} {sec_clean} {sec_clean} {ar}"
            })

    df  = pd.DataFrame(profils)
    #construction du modéle 
    #1.2 le modele apprend motd simples groupe 2 mots 
    #max features limite memoire ram 
    # subliner reduit impact des mot trop repetitf 
    #min df 1 pour garder tous les termes ( meme ceux qui apparaissent dans un seul profil )    
    vec = TfidfVectorizer(ngram_range=(1,2), min_df=1,
                          max_features=10000, sublinear_tf=True)
    mat = vec.fit_transform(df['profil_clean'].tolist())

    print(f" Modèle chargé : {len(df)} profils | {len(vec.vocabulary_)} termes")
    return df, vec, mat, list(structure.keys())


# Charger au démarrage
df_profils, vectorizer, profile_matrix, liste_secteurs = charger_modele()

# Connexion MongoDB
client = MongoClient(MONGO_URI)
col    = client['test']['appeloffres']
print(f" MongoDB connecté — {col.count_documents({})} AO")


# ROUTES API


#  1. Health check
@app.route('/api/health', methods=['GET'])
def health():
    return jsonify({
        'status' : 'ok',
        'modele' : 'TF-IDF Multilingue FR+AR',
        'profils': len(df_profils),
        'port'   : 5001
    })


#  2. Classifier un texte libre 
@app.route('/api/classifier', methods=['POST'])
def classifier():
    """
    Body : { "texte": "fourniture panneaux solaires" }
    """
    data  = request.get_json()
    texte = data.get('texte', '') if data else ''
    if not texte:
        return jsonify({'error': 'texte requis'}), 400
    res = classifier_texte(texte)
    return jsonify(res)


#  3. Classifier un AO par ID + sauvegarder MongoDB 
@app.route('/api/classifier/<ao_id>', methods=['POST'])
def classifier_par_id(ao_id):
    """
    Classifie un AO depuis MongoDB et sauvegarde le résultat
    """
    try:
        doc = col.find_one({'_id': ObjectId(ao_id)})
        if not doc:
            return jsonify({'error': 'AO non trouvé'}), 404

        titre = str(doc.get('titre', '') or '')
        desc  = str(doc.get('description', '') or '')
        texte = f"{titre} {desc}".strip()
        res   = classifier_texte(texte)

        col.update_one(
            {'_id': ObjectId(ao_id)},
            {'$set': {
                'secteur'     : res['secteur'],
                'sous_secteur': res['sous_secteur'],
                'score_class' : res['score'],
                'confiance'   : res['confiance'],
                'langue'      : res['langue'],
                'date_class'  : datetime.utcnow()
            }}
        )
        res['ao_id']     = ao_id
        res['sauvegarde'] = True
        return jsonify(res)

    except Exception as e:
        return jsonify({'error': str(e)}), 500


#  4. Corriger manuellement (bouton correction) 
@app.route('/api/corriger/<ao_id>', methods=['PUT'])
def corriger(ao_id):
    """
    Body : { "secteur": "Bâtiment", "sous_secteur": "Construction" }
    """
    try:
        data         = request.get_json()
        nouveau_sec  = data.get('secteur', '')
        nouveau_sous = data.get('sous_secteur', '')
        secteurs     = data.get('secteurs', [{'secteur': nouveau_sec, 'sous_secteur': nouveau_sous}])


        if not nouveau_sec:
            return jsonify({'error': 'secteur requis'}), 400

        col.update_one(
            {'_id': ObjectId(ao_id)},
            {'$set': {
                'secteur'            : nouveau_sec,
                'sous_secteur'       : nouveau_sous,
                'secteurs'           : secteurs, #  multi-secteurs
                'correction_manuelle': True,
                'date_correction'    : datetime.utcnow(),
                'date_correction'    : datetime.utcnow()
            }}
        )
        return jsonify({
            'success'     : True,
            'ao_id'       : ao_id,
            'secteur'     : nouveau_sec,
            'sous_secteur': nouveau_sous,
            'message'     : 'Classification corrigée '
        })

    except Exception as e:
        return jsonify({'error': str(e)}), 500


# 5. Liste secteurs pour dropdown 
@app.route('/api/secteurs', methods=['GET'])
def get_secteurs():
    sous_par_secteur = {}
    for _, row in df_profils.iterrows():
        sec  = row['secteur']
        sous = row['sous_secteur']
        if sec not in sous_par_secteur:
            sous_par_secteur[sec] = []
        if sous not in sous_par_secteur[sec]:
            sous_par_secteur[sec].append(sous)
    return jsonify({
        'secteurs'      : liste_secteurs,
        'sous_secteurs' : sous_par_secteur,
        'total'         : len(liste_secteurs)
    })


@app.route('/api/classifier/batch', methods=['POST'])
def classifier_batch():
    try:
        data   = request.get_json() or {}
        limite = int(data.get('limite', 200))

        #  Skip les AOs déjà classifiés ET ceux avec correction manuelle
        #cherche ao non classifiées 
        docs = list(col.find(
            {'$or': [
                {'secteur': {'$exists': False}},
                {'secteur': None},
                {'secteur': 'Non classifié'}
            ],
            #ignorer corrections manuelles (important pour ne pas écraser les corrections humaines)
            'correction_manuelle': {'$ne': True}  #  ne jamais écraser les corrections
            },
            {'_id': 1, 'titre': 1, 'description': 1}
        ).limit(limite))

        
         
        if not docs:
            return jsonify({'message': 'Tous les AO sont déjà classifiés', 'count': 0})

        # Traitement parallèle (5 threads)
        def traiter(doc):
            titre = str(doc.get('titre', '') or '')
            desc  = str(doc.get('description', '') or '')
            texte = f"{titre} {desc}".strip()
            res   = classifier_texte(texte)
            return UpdateOne(
                {'_id': doc['_id']},
                {'$set': {
                    'secteur'     : res['secteur'],
                    'sous_secteur': res['sous_secteur'],
                    'score_class' : res['score'],
                    'confiance'   : res['confiance'],
                    'langue'      : res['langue'],
                    'date_class'  : datetime.utcnow()
                }}
            )
       #on utiliste thread.. pour le parallélisme puis bulk write pour une seule transaction mongodb
        with ThreadPoolExecutor(max_workers=5) as executor:
            operations = list(executor.map(traiter, docs))

        #une seule requete mongodb
        col.bulk_write(operations)
        return jsonify({'success': True, 'count': len(operations)})

    except Exception as e:
        return jsonify({'error': str(e)}), 500



#lancment de l'api flask
if __name__ == '__main__':
    print("\n Flask API démarrée sur http://localhost:5001\n")
    app.run(host='0.0.0.0', port=5001, debug=True)
