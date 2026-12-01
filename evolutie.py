"""
evolutie.py — demonstrație simplă de algoritm genetic.

O populație de șiruri aleatorii „evoluează" generație după generație
până când unul dintre ele devine identic cu textul-țintă.

Rulare:  python evolutie.py
"""

import random
import sys

# ============================================================
# PARAMETRI — modifică-i liber ca să experimentezi
# ============================================================

TINTA = "Daily Business"   # textul pe care populația trebuie să-l „descopere"

MARIME_POPULATIE = 100     # câte șiruri (indivizi) are fiecare generație (minimum 2)
RATA_MUTATIE = 0.015       # șansa ca un caracter să fie înlocuit aleatoriu (0.015 = 1,5%)
PROCENT_ELITA = 0.10       # cei mai buni 10% trec neschimbați în generația următoare
PROCENT_PARINTI = 0.50     # părinții se aleg doar din cea mai bună jumătate a populației

MAX_GENERATII = 10_000     # plasă de siguranță: oprire dacă ținta nu e atinsă până aici
SAMANTA = None             # pune un număr (ex. 42) ca să obții exact aceeași rulare de fiecare dată

# „Genele" posibile: litere mici și mari, spațiu și diacritice românești.
ALFABET = (
    "abcdefghijklmnopqrstuvwxyz"
    "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
    " "
    "ăâîșțĂÂÎȘȚ"
)

# Dacă schimbi ținta și ea conține caractere care lipsesc din alfabet
# (cifre, punctuație etc.), le adăugăm automat — altfel ținta n-ar putea
# fi atinsă niciodată.
for caracter in TINTA:
    if caracter not in ALFABET:
        ALFABET += caracter


# ============================================================
# COMPONENTELE ALGORITMULUI
# ============================================================

def sir_aleator():
    """Creează un individ: un șir aleatoriu, de aceeași lungime cu ținta."""
    return "".join(random.choice(ALFABET) for _ in range(len(TINTA)))


def fitness(sir):
    """Scorul unui individ = câte caractere sunt pe poziția corectă."""
    scor = 0
    for caracter, caracter_tinta in zip(sir, TINTA):
        if caracter == caracter_tinta:
            scor += 1
    return scor


def incruciseaza(mama, tata):
    """Încrucișare: pe fiecare poziție, copilul moștenește caracterul
    de la unul dintre cei doi părinți, ales la întâmplare."""
    copil = ""
    for gena_mama, gena_tata in zip(mama, tata):
        copil += random.choice([gena_mama, gena_tata])
    return copil


def muteaza(sir):
    """Mutație: fiecare caracter are șansa RATA_MUTATIE de a fi înlocuit
    cu unul aleatoriu. Mutațiile aduc „gene" noi, care poate nu existau
    deloc în populație."""
    rezultat = ""
    for caracter in sir:
        if random.random() < RATA_MUTATIE:
            rezultat += random.choice(ALFABET)
        else:
            rezultat += caracter
    return rezultat


def generatia_urmatoare(populatie):
    """Construiește o generație nouă. Primește populația deja sortată
    descrescător după fitness (cei mai buni sunt primii)."""
    # 1. Elitism: cei mai buni indivizi sunt copiați neschimbați,
    #    ca să nu pierdem niciodată cea mai bună soluție găsită.
    numar_elita = round(MARIME_POPULATIE * PROCENT_ELITA)
    noua_populatie = populatie[:numar_elita]

    # 2. Selecție: doar indivizii din partea de sus a clasamentului
    #    au dreptul să devină părinți.
    numar_parinti = max(2, round(MARIME_POPULATIE * PROCENT_PARINTI))
    parinti_buni = populatie[:numar_parinti]

    # 3. Completăm restul populației cu copii: alegem doi părinți buni
    #    diferiți, îi încrucișăm, apoi aplicăm mutații copilului.
    while len(noua_populatie) < MARIME_POPULATIE:
        mama, tata = random.sample(parinti_buni, 2)
        copil = incruciseaza(mama, tata)
        copil = muteaza(copil)
        noua_populatie.append(copil)

    return noua_populatie


# ============================================================
# PROGRAMUL PRINCIPAL
# ============================================================

def main():
    # Pe Windows, forțăm UTF-8 ca diacriticele să se afișeze corect
    # (inclusiv când rezultatul e redirecționat într-un fișier).
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")

    # Cu SAMANTA = None, fiecare rulare e diferită.
    random.seed(SAMANTA)

    # Generația 0: populația de pornire, complet aleatorie.
    populatie = [sir_aleator() for _ in range(MARIME_POPULATIE)]
    generatie = 0

    while True:
        # Sortăm populația: cel mai bun individ ajunge pe prima poziție.
        populatie.sort(key=fitness, reverse=True)
        cel_mai_bun = populatie[0]
        scor = fitness(cel_mai_bun)

        print(f'Generația {generatie:4d} | "{cel_mai_bun}" | scor {scor}/{len(TINTA)}')

        # Ne oprim când toate caracterele sunt pe poziția corectă.
        if scor == len(TINTA):
            print(f"\nȚinta a fost atinsă. Generații necesare: {generatie}.")
            break

        if generatie >= MAX_GENERATII:
            print(f"\nM-am oprit la generația {MAX_GENERATII} fără să ating ținta.")
            break

        populatie = generatia_urmatoare(populatie)
        generatie += 1


if __name__ == "__main__":
    main()
