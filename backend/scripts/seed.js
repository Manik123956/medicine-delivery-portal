require('dotenv').config({ path: require('path').resolve(__dirname, '..', '..', '.env') });
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const Category = require('../models/Category');
const Medicine = require('../models/Medicine');
const Admin = require('../models/Admin');

const products = [
  {
    "name": "Paracetamol 500mg",
    "category": "Pain Relief",
    "price": 25,
    "manufacturer": "Generic Pharma",
    "prescriptionRequired": false,
    "description": "Analgesic / antipyretic"
  },
  {
    "name": "Dolo 650 Tablet",
    "category": "Pain Relief",
    "price": 34,
    "manufacturer": "Micro Labs",
    "prescriptionRequired": false,
    "description": "Paracetamol 650 mg"
  },
  {
    "name": "Crocin Advance 500",
    "category": "Pain Relief",
    "price": 23,
    "manufacturer": "Haleon",
    "prescriptionRequired": false,
    "description": "Paracetamol 500 mg"
  },
  {
    "name": "Calpol 650 Tablet",
    "category": "Pain Relief",
    "price": 31,
    "manufacturer": "GSK",
    "prescriptionRequired": false,
    "description": "Paracetamol 650 mg"
  },
  {
    "name": "Ibuprofen 400mg",
    "category": "Pain Relief",
    "price": 38,
    "manufacturer": "Generic Pharma",
    "prescriptionRequired": false,
    "description": "Ibuprofen 400 mg"
  },
  {
    "name": "Diclofenac 50mg",
    "category": "Pain Relief",
    "price": 42,
    "manufacturer": "Generic Pharma",
    "prescriptionRequired": true,
    "description": "Diclofenac sodium 50 mg"
  },
  {
    "name": "Naproxen 250mg",
    "category": "Pain Relief",
    "price": 48,
    "manufacturer": "Generic Pharma",
    "prescriptionRequired": true,
    "description": "Naproxen 250 mg"
  },
  {
    "name": "Aspirin 75mg",
    "category": "Cardiac Care",
    "price": 22,
    "manufacturer": "Generic Pharma",
    "prescriptionRequired": true,
    "description": "Acetylsalicylic acid 75 mg"
  },
  {
    "name": "Cetirizine 10mg",
    "category": "Cold & Cough",
    "price": 18,
    "manufacturer": "Generic Pharma",
    "prescriptionRequired": false,
    "description": "Cetirizine 10 mg"
  },
  {
    "name": "Cetzine Tablet",
    "category": "Cold & Cough",
    "price": 26,
    "manufacturer": "GSK",
    "prescriptionRequired": false,
    "description": "Cetirizine 10 mg"
  },
  {
    "name": "Levocetirizine 5mg",
    "category": "Cold & Cough",
    "price": 24,
    "manufacturer": "Generic Pharma",
    "prescriptionRequired": true,
    "description": "Levocetirizine 5 mg"
  },
  {
    "name": "Fexofenadine 120mg",
    "category": "Cold & Cough",
    "price": 76,
    "manufacturer": "Generic Pharma",
    "prescriptionRequired": true,
    "description": "Fexofenadine 120 mg"
  },
  {
    "name": "Loratadine 10mg",
    "category": "Cold & Cough",
    "price": 32,
    "manufacturer": "Generic Pharma",
    "prescriptionRequired": false,
    "description": "Loratadine 10 mg"
  },
  {
    "name": "Ambroxol Cough Syrup",
    "category": "Cold & Cough",
    "price": 92,
    "manufacturer": "Generic Pharma",
    "prescriptionRequired": false,
    "description": "Ambroxol formulation"
  },
  {
    "name": "ORS Powder Sachet",
    "category": "First Aid",
    "price": 21,
    "manufacturer": "Generic Pharma",
    "prescriptionRequired": false,
    "description": "Oral rehydration salts"
  },
  {
    "name": "Vitamin C 500mg",
    "category": "Vitamins & Supplements",
    "price": 65,
    "manufacturer": "Generic Pharma",
    "prescriptionRequired": false,
    "description": "Ascorbic acid 500 mg"
  },
  {
    "name": "Vitamin D3 600IU",
    "category": "Vitamins & Supplements",
    "price": 145,
    "manufacturer": "Generic Pharma",
    "prescriptionRequired": false,
    "description": "Cholecalciferol 600 IU"
  },
  {
    "name": "Vitamin B-Complex",
    "category": "Vitamins & Supplements",
    "price": 88,
    "manufacturer": "Generic Pharma",
    "prescriptionRequired": false,
    "description": "Vitamin B complex"
  },
  {
    "name": "Multivitamin Tablets",
    "category": "Vitamins & Supplements",
    "price": 160,
    "manufacturer": "Generic Pharma",
    "prescriptionRequired": false,
    "description": "Multivitamin supplement"
  },
  {
    "name": "Calcium + Vitamin D3",
    "category": "Vitamins & Supplements",
    "price": 135,
    "manufacturer": "Generic Pharma",
    "prescriptionRequired": false,
    "description": "Calcium and vitamin D3"
  },
  {
    "name": "Ferrous Ascorbate + Folic Acid",
    "category": "Vitamins & Supplements",
    "price": 110,
    "manufacturer": "Generic Pharma",
    "prescriptionRequired": true,
    "description": "Iron and folic acid"
  },
  {
    "name": "Zinc 20mg",
    "category": "Vitamins & Supplements",
    "price": 52,
    "manufacturer": "Generic Pharma",
    "prescriptionRequired": false,
    "description": "Zinc 20 mg"
  },
  {
    "name": "Becosules Capsule",
    "category": "Vitamins & Supplements",
    "price": 48,
    "manufacturer": "Pfizer",
    "prescriptionRequired": false,
    "description": "Vitamin B-complex + C"
  },
  {
    "name": "Metformin 500mg",
    "category": "Diabetes Care",
    "price": 28,
    "manufacturer": "Generic Pharma",
    "prescriptionRequired": true,
    "description": "Metformin 500 mg"
  },
  {
    "name": "Glycomet 500 Tablet",
    "category": "Diabetes Care",
    "price": 20,
    "manufacturer": "USV",
    "prescriptionRequired": true,
    "description": "Metformin 500 mg"
  },
  {
    "name": "Glimepiride 1mg",
    "category": "Diabetes Care",
    "price": 38,
    "manufacturer": "Generic Pharma",
    "prescriptionRequired": true,
    "description": "Glimepiride 1 mg"
  },
  {
    "name": "Glucometer Test Strips",
    "category": "Diabetes Care",
    "price": 420,
    "manufacturer": "Healthcare Supplies",
    "prescriptionRequired": false,
    "description": "Blood glucose test strips"
  },
  {
    "name": "Insulin Glargine Pen",
    "category": "Diabetes Care",
    "price": 850,
    "manufacturer": "Biocon",
    "prescriptionRequired": true,
    "description": "Insulin glargine pen"
  },
  {
    "name": "Pantoprazole 40mg",
    "category": "Digestive Health",
    "price": 55,
    "manufacturer": "Generic Pharma",
    "prescriptionRequired": true,
    "description": "Pantoprazole 40 mg"
  },
  {
    "name": "Pan 40 Tablet",
    "category": "Digestive Health",
    "price": 127,
    "manufacturer": "Alkem",
    "prescriptionRequired": true,
    "description": "Pantoprazole 40 mg"
  },
  {
    "name": "Omeprazole 20mg",
    "category": "Digestive Health",
    "price": 34,
    "manufacturer": "Generic Pharma",
    "prescriptionRequired": true,
    "description": "Omeprazole 20 mg"
  },
  {
    "name": "Antacid Suspension",
    "category": "Digestive Health",
    "price": 95,
    "manufacturer": "Generic Pharma",
    "prescriptionRequired": false,
    "description": "Antacid oral suspension"
  },
  {
    "name": "Loperamide 2mg",
    "category": "Digestive Health",
    "price": 22,
    "manufacturer": "Generic Pharma",
    "prescriptionRequired": true,
    "description": "Loperamide 2 mg"
  },
  {
    "name": "Lactulose Solution",
    "category": "Digestive Health",
    "price": 145,
    "manufacturer": "Generic Pharma",
    "prescriptionRequired": true,
    "description": "Lactulose solution"
  },
  {
    "name": "Clotrimazole 1% Cream",
    "category": "Skin Care",
    "price": 62,
    "manufacturer": "Generic Pharma",
    "prescriptionRequired": false,
    "description": "Clotrimazole topical cream"
  },
  {
    "name": "Calamine Lotion",
    "category": "Skin Care",
    "price": 78,
    "manufacturer": "Generic Pharma",
    "prescriptionRequired": false,
    "description": "Calamine lotion"
  },
  {
    "name": "Moisturizing Lotion",
    "category": "Skin Care",
    "price": 185,
    "manufacturer": "Generic Pharma",
    "prescriptionRequired": false,
    "description": "Skin moisturizer"
  },
  {
    "name": "Aloe Vera Gel",
    "category": "Skin Care",
    "price": 120,
    "manufacturer": "Generic Pharma",
    "prescriptionRequired": false,
    "description": "Aloe vera topical gel"
  },
  {
    "name": "Sunscreen SPF 50",
    "category": "Skin Care",
    "price": 299,
    "manufacturer": "Healthcare Supplies",
    "prescriptionRequired": false,
    "description": "Broad spectrum sunscreen"
  },
  {
    "name": "Antiseptic Liquid",
    "category": "First Aid",
    "price": 85,
    "manufacturer": "Generic Pharma",
    "prescriptionRequired": false,
    "description": "Antiseptic solution"
  },
  {
    "name": "Povidone Iodine 5%",
    "category": "First Aid",
    "price": 98,
    "manufacturer": "Generic Pharma",
    "prescriptionRequired": false,
    "description": "Povidone iodine solution"
  },
  {
    "name": "Adhesive Bandages",
    "category": "First Aid",
    "price": 45,
    "manufacturer": "Healthcare Supplies",
    "prescriptionRequired": false,
    "description": "Adhesive wound dressings"
  },
  {
    "name": "Sterile Gauze Pads",
    "category": "First Aid",
    "price": 65,
    "manufacturer": "Healthcare Supplies",
    "prescriptionRequired": false,
    "description": "Sterile gauze dressing"
  },
  {
    "name": "Medical Adhesive Tape",
    "category": "First Aid",
    "price": 35,
    "manufacturer": "Healthcare Supplies",
    "prescriptionRequired": false,
    "description": "Medical paper tape"
  },
  {
    "name": "Toothpaste Fluoride",
    "category": "Personal Care",
    "price": 95,
    "manufacturer": "Healthcare Supplies",
    "prescriptionRequired": false,
    "description": "Fluoride dental care"
  },
  {
    "name": "Chlorhexidine Mouthwash",
    "category": "Personal Care",
    "price": 130,
    "manufacturer": "Generic Pharma",
    "prescriptionRequired": false,
    "description": "Chlorhexidine mouthwash"
  },
  {
    "name": "Hand Sanitizer 500ml",
    "category": "Personal Care",
    "price": 160,
    "manufacturer": "Healthcare Supplies",
    "prescriptionRequired": false,
    "description": "Alcohol-based hand sanitizer"
  },
  {
    "name": "Digital Thermometer",
    "category": "Personal Care",
    "price": 175,
    "manufacturer": "Healthcare Supplies",
    "prescriptionRequired": false,
    "description": "Digital clinical thermometer"
  },
  {
    "name": "Amlodipine 5mg",
    "category": "Cardiac Care",
    "price": 32,
    "manufacturer": "Generic Pharma",
    "prescriptionRequired": true,
    "description": "Amlodipine 5 mg"
  },
  {
    "name": "Atorvastatin 10mg",
    "category": "Cardiac Care",
    "price": 54,
    "manufacturer": "Generic Pharma",
    "prescriptionRequired": true,
    "description": "Atorvastatin 10 mg"
  }
];

// Additional 50 catalogue entries (100 total demo products). Prices and stock are illustrative.
products.push(...[
  {
    "name": "Telmisartan 40mg",
    "category": "Cardiac Care",
    "price": 42,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": true,
    "description": "Telmisartan 40 mg tablet. Prescription medicine; use only as prescribed."
  },
  {
    "name": "Losartan 50mg",
    "category": "Cardiac Care",
    "price": 38,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": true,
    "description": "Losartan potassium 50 mg tablet. Prescription medicine."
  },
  {
    "name": "Metoprolol 25mg",
    "category": "Cardiac Care",
    "price": 26,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": true,
    "description": "Metoprolol tartrate 25 mg tablet. Prescription medicine."
  },
  {
    "name": "Rosuvastatin 10mg",
    "category": "Cardiac Care",
    "price": 58,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": true,
    "description": "Rosuvastatin 10 mg tablet. Prescription medicine."
  },
  {
    "name": "Clopidogrel 75mg",
    "category": "Cardiac Care",
    "price": 44,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": true,
    "description": "Clopidogrel 75 mg tablet. Prescription medicine."
  },
  {
    "name": "Atenolol 50mg",
    "category": "Cardiac Care",
    "price": 29,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": true,
    "description": "Atenolol 50 mg tablet. Prescription medicine."
  },
  {
    "name": "Glimepiride 2mg",
    "category": "Diabetes Care",
    "price": 42,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": true,
    "description": "Glimepiride 2 mg tablet. Prescription medicine."
  },
  {
    "name": "Sitagliptin 100mg",
    "category": "Diabetes Care",
    "price": 115,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": true,
    "description": "Sitagliptin 100 mg tablet. Prescription medicine."
  },
  {
    "name": "Teneligliptin 20mg",
    "category": "Diabetes Care",
    "price": 68,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": true,
    "description": "Teneligliptin 20 mg tablet. Prescription medicine."
  },
  {
    "name": "Vildagliptin 50mg",
    "category": "Diabetes Care",
    "price": 72,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": true,
    "description": "Vildagliptin 50 mg tablet. Prescription medicine."
  },
  {
    "name": "Levothyroxine 50mcg",
    "category": "Thyroid Care",
    "price": 22,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": true,
    "description": "Levothyroxine 50 mcg tablet. Prescription medicine."
  },
  {
    "name": "Levothyroxine 100mcg",
    "category": "Thyroid Care",
    "price": 32,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": true,
    "description": "Levothyroxine 100 mcg tablet. Prescription medicine."
  },
  {
    "name": "Montelukast 10mg",
    "category": "Respiratory & Allergy",
    "price": 48,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": true,
    "description": "Montelukast 10 mg tablet. Prescription medicine."
  },
  {
    "name": "Salbutamol Inhaler 100mcg",
    "category": "Respiratory & Allergy",
    "price": 165,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": true,
    "description": "Salbutamol metered-dose inhaler, 100 mcg per actuation. Prescription status may vary; demo listing requires prescription."
  },
  {
    "name": "Budesonide Inhaler 200mcg",
    "category": "Respiratory & Allergy",
    "price": 210,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": true,
    "description": "Budesonide inhaler, 200 mcg per actuation. Prescription medicine."
  },
  {
    "name": "Guaifenesin Syrup",
    "category": "Respiratory & Allergy",
    "price": 88,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": false,
    "description": "Guaifenesin cough expectorant syrup. Check label and pharmacist advice."
  },
  {
    "name": "Dextromethorphan Syrup",
    "category": "Respiratory & Allergy",
    "price": 92,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": true,
    "description": "Dextromethorphan cough syrup. Use only as directed on label or by clinician."
  },
  {
    "name": "Amoxicillin 500mg",
    "category": "Antibiotics",
    "price": 76,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": true,
    "description": "Amoxicillin 500 mg capsule. Antibiotic; prescription required. Complete only the prescribed course."
  },
  {
    "name": "Azithromycin 500mg",
    "category": "Antibiotics",
    "price": 96,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": true,
    "description": "Azithromycin 500 mg tablet. Antibiotic; prescription required."
  },
  {
    "name": "Cefixime 200mg",
    "category": "Antibiotics",
    "price": 112,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": true,
    "description": "Cefixime 200 mg tablet. Antibiotic; prescription required."
  },
  {
    "name": "Ciprofloxacin 500mg",
    "category": "Antibiotics",
    "price": 54,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": true,
    "description": "Ciprofloxacin 500 mg tablet. Antibiotic; prescription required."
  },
  {
    "name": "Doxycycline 100mg",
    "category": "Antibiotics",
    "price": 45,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": true,
    "description": "Doxycycline 100 mg capsule. Antibiotic; prescription required."
  },
  {
    "name": "Metronidazole 400mg",
    "category": "Antibiotics",
    "price": 28,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": true,
    "description": "Metronidazole 400 mg tablet. Prescription medicine."
  },
  {
    "name": "Mupirocin 2% Ointment",
    "category": "Skin Care",
    "price": 88,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": true,
    "description": "Mupirocin 2% topical ointment. Prescription medicine; external use only."
  },
  {
    "name": "Hydrocortisone 1% Cream",
    "category": "Skin Care",
    "price": 72,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": true,
    "description": "Hydrocortisone 1% topical cream. Use only as advised; external use only."
  },
  {
    "name": "Benzoyl Peroxide 2.5% Gel",
    "category": "Skin Care",
    "price": 115,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": false,
    "description": "Benzoyl peroxide 2.5% topical gel. External use only; follow product directions."
  },
  {
    "name": "Ketoconazole 2% Cream",
    "category": "Skin Care",
    "price": 68,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": true,
    "description": "Ketoconazole 2% topical cream. External use only."
  },
  {
    "name": "Permethrin 5% Cream",
    "category": "Skin Care",
    "price": 92,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": true,
    "description": "Permethrin 5% topical cream. Use exactly as directed by a clinician."
  },
  {
    "name": "Ofloxacin Eye Drops",
    "category": "Eye & Ear Care",
    "price": 48,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": true,
    "description": "Ofloxacin ophthalmic drops. Prescription medicine; do not use without medical advice."
  },
  {
    "name": "Carboxymethylcellulose Eye Drops",
    "category": "Eye & Ear Care",
    "price": 95,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": false,
    "description": "Carboxymethylcellulose lubricating eye drops. Check product label and pharmacist advice."
  },
  {
    "name": "Ciprofloxacin Ear Drops",
    "category": "Eye & Ear Care",
    "price": 62,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": true,
    "description": "Ciprofloxacin otic drops. Prescription medicine."
  },
  {
    "name": "Iron Folic Acid Tablets",
    "category": "Vitamins & Supplements",
    "price": 98,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": false,
    "description": "Iron and folic acid supplement. Use according to clinician or label guidance."
  },
  {
    "name": "Vitamin B12 1500mcg",
    "category": "Vitamins & Supplements",
    "price": 125,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": false,
    "description": "Methylcobalamin 1500 mcg supplement. Check label for exact formulation."
  },
  {
    "name": "Magnesium 250mg",
    "category": "Vitamins & Supplements",
    "price": 145,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": false,
    "description": "Magnesium 250 mg supplement. Confirm formulation and suitability with a pharmacist."
  },
  {
    "name": "Vitamin K2 + D3",
    "category": "Vitamins & Supplements",
    "price": 185,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": false,
    "description": "Vitamin K2 and D3 supplement. Check exact strength on pack."
  },
  {
    "name": "Folic Acid 5mg",
    "category": "Vitamins & Supplements",
    "price": 24,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": true,
    "description": "Folic acid 5 mg tablet. Use as advised by a healthcare professional."
  },
  {
    "name": "Ondansetron 4mg",
    "category": "Digestive Health",
    "price": 32,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": true,
    "description": "Ondansetron 4 mg tablet. Prescription medicine."
  },
  {
    "name": "Domperidone 10mg",
    "category": "Digestive Health",
    "price": 28,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": true,
    "description": "Domperidone 10 mg tablet. Prescription medicine."
  },
  {
    "name": "Rabeprazole 20mg",
    "category": "Digestive Health",
    "price": 58,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": true,
    "description": "Rabeprazole 20 mg tablet. Prescription medicine."
  },
  {
    "name": "Dicyclomine 10mg",
    "category": "Digestive Health",
    "price": 35,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": true,
    "description": "Dicyclomine 10 mg tablet. Prescription medicine."
  },
  {
    "name": "Sucralfate Suspension",
    "category": "Digestive Health",
    "price": 108,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": true,
    "description": "Sucralfate oral suspension. Prescription medicine."
  },
  {
    "name": "ORS Ready-to-Drink Solution",
    "category": "First Aid",
    "price": 35,
    "manufacturer": "Healthcare supplies",
    "prescriptionRequired": false,
    "description": "Oral rehydration solution. Follow pack instructions; not a substitute for medical assessment when severely unwell."
  },
  {
    "name": "Chlorhexidine 0.2% Mouthwash",
    "category": "Personal Care",
    "price": 145,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": true,
    "description": "Chlorhexidine 0.2% mouthwash. Use for the duration advised by a dental professional."
  },
  {
    "name": "Saline Nasal Spray",
    "category": "Respiratory & Allergy",
    "price": 85,
    "manufacturer": "Healthcare supplies",
    "prescriptionRequired": false,
    "description": "Sterile saline nasal spray for nasal moisturising. Follow label directions."
  },
  {
    "name": "Calcium 500mg Tablets",
    "category": "Bone & Joint Care",
    "price": 105,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": false,
    "description": "Calcium 500 mg supplement. Check elemental calcium amount on the pack."
  },
  {
    "name": "Alendronate 70mg",
    "category": "Bone & Joint Care",
    "price": 88,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": true,
    "description": "Alendronate 70 mg tablet. Prescription medicine; specific administration instructions apply."
  },
  {
    "name": "Diclofenac Gel 1%",
    "category": "Pain Relief",
    "price": 78,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": true,
    "description": "Diclofenac 1% topical gel. External use only; follow label and pharmacist advice."
  },
  {
    "name": "Methyl Salicylate Pain Balm",
    "category": "Pain Relief",
    "price": 65,
    "manufacturer": "Healthcare supplies",
    "prescriptionRequired": false,
    "description": "Topical pain-relief balm. External use only; avoid eyes and broken skin."
  },
  {
    "name": "Tranexamic Acid 500mg",
    "category": "Women's Health",
    "price": 95,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": true,
    "description": "Tranexamic acid 500 mg tablet. Prescription medicine; use only after medical evaluation."
  },
  {
    "name": "Clotrimazole Vaginal Tablet",
    "category": "Women's Health",
    "price": 78,
    "manufacturer": "Generic medicine",
    "prescriptionRequired": true,
    "description": "Clotrimazole vaginal tablet. Use only as advised by a qualified healthcare professional."
  }
]);

const categories = [...new Set(products.map(p => p.category))];
(async () => {
  try {
    await connectDB();
    const categoryMap = {};
    for (const name of categories) {
      const categorySlug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const doc = await Category.findOneAndUpdate({ name }, { $set: { description: `${name} catalogue section`, image: `/images/categories/${categorySlug}.svg`, isActive: true, sortOrder: categories.indexOf(name) } }, { upsert: true, new: true });
      categoryMap[name] = doc._id;
    }
    let created = 0, updated = 0;
    for (const p of products) {
      const slug = p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      // Keep tags within the schema limit. The full category name remains in the
      // Category collection; this compact tag is only a searchable label.
      const categoryTag = p.category.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50);
      const payload = {
        ...p,
        category: categoryMap[p.category],
        image: `/images/medicines/${slug}.svg`,
        stock: 60,
        expiryDate: new Date(Date.now() + 540 * 86400000),
        isActive: true,
        status: 'active',
        tags: [categoryTag]
      };
      const result = await Medicine.updateOne(
        { name: p.name },
        // Preserve existing catalogue records, including their stock and prices.
        // Only create records that do not already exist.
        { $setOnInsert: { ...payload, views: 0, salesCount: 0, sortOrder: 0 } },
        { upsert: true, runValidators: true, setDefaultsOnInsert: true }
      );
      if (result.upsertedCount) created++;
      else updated++;
    }
    // Admin accounts are created separately from private .env credentials.
    console.log('Administrator accounts are managed separately with: npm run create-admin');
    console.log(`Seed complete: ${created} new medicines added; ${updated} existing medicines preserved across ${categories.length} categories. Existing users, orders, stock, and prices were not overwritten.`);
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Seeding error:', error);
    await mongoose.disconnect().catch(() => {});
    process.exit(1);
  }
})();
