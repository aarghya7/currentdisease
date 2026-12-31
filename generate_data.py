import json
from pathlib import Path

# Raw data (can be changed to read from CSV/API)
ncd_data = {
    "hypertension": {"screened": 408770165, "diagnosed": 70085914, "treated": 55719735},
    "diabetes": {"screened": 406872185, "diagnosed": 46848982, "treated": 33934012},
    "oral_cancer": {"screened": 347130399, "diagnosed": 214208},
    "breast_cancer": {"screened": 162445340, "diagnosed": 77107},
    "cervical_cancer": {"screened": 87317364, "diagnosed": 93062},
}

outbreaks_2026 = {
    "total_weeks_1_to_10": 411,
    "main_diseases": ["Acute Diarrhoeal Disease", "Food Poisoning", "Chickenpox",
                       "Measles", "Dengue", "Chikungunya", "Malaria", "Cholera"]
}

urban_trends = {
    "t2d": {"2000_2005": 13, "2021_2025": 21},
    "hypertension": {"2000_2005": 29, "2021_2025": 31},
    "general_obesity": {"2000_2005": 24, "2016_2020": 36},
    "abdominal_obesity": {"2000_2005": 47, "2016_2020": 72},
}

city_diabetes = {"Madurai": 36, "Mumbai": 16}

output = {
    "ncd": ncd_data,
    "outbreaks": outbreaks_2026,
    "urban_trends": urban_trends,
    "city_diabetes": city_diabetes,
    "generated_at": "2026-12-31"
}

Path("data").mkdir(exist_ok=True)
with open("data/diseases.json", "w", encoding="utf-8") as f:
    json.dump(output, f, ensure_ascii=False, indent=2)

print("✅ data/diseases.json generated")
