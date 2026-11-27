import json
import os
import re

text = """INGREDIENTS: Cereal Products (6796) (Rice Meal (4496) , Corn Meal (2396)1 , Edible Vegetable Oil = 'Seasoning (Spices and Condiments, lodised Salt; Sugar; Flavour (Natural and Nature Identical Flavouring Substances), Black Salt; Tomato Powder; Acidity (330, 296, 334) , Colur (160c,, Maltodextrin) , Gram Meal (0.590)"""

lays_text = """Ingredients: Potato, Edible Vegetable Oil (Palmolein), Iodized Salt, *Antioxidant (INS 319, INS 320, INS 321), Sequestrants (INS 452)"""

# Load fssai_ins_data.json
ins_path = os.path.join(os.path.dirname(__file__), "pipeline", "fssai_ins_data.json")
with open(ins_path, "r", encoding="utf-8") as f:
    db = json.load(f)

# Build normalized mapping
code_to_entry = {}
for cat_key, items in db.items():
    cat_name = cat_key.replace("_", " ").title()
    if cat_key == "acidity_regulators":
        cat_name = "Acidity Regulators"
    elif cat_key == "emulsifiers_and_stabilizers":
        cat_name = "Emulsifiers & Stabilizers"
    elif cat_key == "flavour_enhancers":
        cat_name = "Flavour Enhancers"
    for code_str, chem_name in items.items():
        clean_num = code_str.upper().replace("INS", "").strip().lower()
        code_to_entry[clean_num] = {
            "code": code_str,
            "name": chem_name,
            "category": cat_name,
            "status": "APPROVED",
            "details": "Permitted statutory food additive under FSSAI Standards Regulations.",
        }

# Also ensure 160c and 452 are in code_to_entry
if "160c" not in code_to_entry:
    code_to_entry["160c"] = {
        "code": "INS 160c",
        "name": "Paprika oleoresin (Capsanthin)",
        "category": "Colours",
        "status": "APPROVED",
        "details": "Permitted statutory food colour under FSSAI Standards Regulations.",
    }
if "452" not in code_to_entry:
    code_to_entry["452"] = {
        "code": "INS 452",
        "name": "Polyphosphates",
        "category": "Sequestrants & Stabilizers",
        "status": "APPROVED",
        "details": "Permitted statutory food additive under FSSAI Standards Regulations.",
    }

def extract_ins_from_text(raw_text):
    results = []
    seen = set()

    # 1. Direct INS prefix matching
    for m in re.finditer(r"\bINS\s*([0-9]{3,4}(?:\([a-z0-9ivx]+\))?[a-z]?)\b", raw_text, re.IGNORECASE):
        c = m.group(1).lower().strip()
        if c in code_to_entry and c not in seen:
            seen.add(c)
            results.append(code_to_entry[c])

    # 2. Number lists following additive categories
    category_regex = re.compile(
        r"(?:acidity(?:\s*regulators?)?|preservatives?|antioxidants?|emulsifiers?(?:\s*(?:and|&)\s*stabilizers?)?|colou?r[s\w]*|flavou?r\s*enhancers?|sweeteners?|sequestrants?|ins(?:\s*numbers?)?)[\s:]*[\(\[]\s*([^\)\]\n\r]+)",
        re.IGNORECASE,
    )
    for m in category_regex.finditer(raw_text):
        inner = m.group(1)
        sub_codes = re.findall(r"\b([0-9]{3,4}(?:\([a-z0-9ivx]+\))?[a-z]?)\b", inner, re.IGNORECASE)
        for sc in sub_codes:
            sc_clean = sc.lower().strip()
            if sc_clean in code_to_entry and sc_clean not in seen:
                seen.add(sc_clean)
                results.append(code_to_entry[sc_clean])

    # 3. Known INS code numbers appearing in ingredient lists
    for code_key, entry in code_to_entry.items():
        if code_key not in seen:
            pat = rf"(?:[\(,\s\[]|^){re.escape(code_key)}(?:[\),\s\]\.]|$)"
            if re.search(pat, raw_text, re.IGNORECASE):
                seen.add(code_key)
                results.append(entry)

    return results

print("Chips extracted additives:")
for item in extract_ins_from_text(text):
    print(f" - [{item['code']}] {item['name']} ({item['category']})")

print("\nLays extracted additives:")
for item in extract_ins_from_text(lays_text):
    print(f" - [{item['code']}] {item['name']} ({item['category']})")
