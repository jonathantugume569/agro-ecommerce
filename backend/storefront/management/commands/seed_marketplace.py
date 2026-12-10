import random
import uuid
from decimal import Decimal
from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone
from django.utils.text import slugify

from storefront.models import (
    AdminProfile,
    Category,
    Dealer,
    Dealership,
    Delivery,
    Farmer,
    Order,
    OrderItem,
    PaymentMethod,
    Product,
    User,
    Verification,
)

CATEGORIES_DATA = [
    {
        "label": "Seeds",
        "searchTerm": "seeds",
        "icon": "PlantIcon",
        "subcategories": [
            "Vegetables",
            "Fruits",
            "Grains",
            "Trees",
            "Flowers",
            "Herbs",
            "Cash crops",
            "Tubers",
        ],
    },
    {
        "label": "Tools",
        "searchTerm": "tools",
        "icon": "WrenchIcon",
        "subcategories": [
            "Hand tools",
            "Power tools",
            "Irrigation",
            "Harvesting",
            "Soil preparation",
            "Planting and seeding",
            "Fencing and trellising",
        ],
    },
    {
        "label": "Fertilizers",
        "searchTerm": "fertilizers",
        "icon": "DropIcon",
        "subcategories": [
            "Organic",
            "Inorganic",
            "Slow-release",
            "Liquid",
            "Foliar",
            "Micronutrient",
        ],
    },
    {
        "label": "Pesticides",
        "searchTerm": "pesticides",
        "icon": "BugIcon",
        "subcategories": [
            "Insecticides",
            "Herbicides",
            "Fungicides",
            "Rodenticides",
            "Nematicides",
        ],
    },
    {
        "label": "Irrigation",
        "searchTerm": "irrigation",
        "icon": "ShowerIcon",
        "subcategories": [
            "Drip irrigation",
            "Sprinkler irrigation",
            "Surface irrigation",
            "Subsurface irrigation",
        ],
    },
    {
        "label": "Livestock",
        "searchTerm": "livestock",
        "icon": "CowIcon",
        "subcategories": [
            "Cattle",
            "Poultry",
            "Sheep and goats",
            "Pigs",
            "Aquaculture",
        ],
    },
    {
        "label": "Greenhouse",
        "searchTerm": "greenhouse supplies",
        "icon": "WarehouseIcon",
        "subcategories": [
            "Greenhouse structures",
            "Climate control systems",
            "Hydroponics and aquaponics systems",
        ],
    },
    {
        "label": "Expertise",
        "searchTerm": "farm management",
        "icon": "ChartBarIcon",
        "subcategories": [
            "Farm planning and scheduling",
            "Crop monitoring and analysis",
            "Livestock management",
            "Financial management",
        ],
    },
]

# Subcategory -> list of (Product Base Name, Unit, Min UGX Price, Max UGX Price)
CATALOG_TEMPLATES = {
    # SEEDS
    "Vegetables": [
        ("Sukuma Wiki Collard F1 Seeds", "100g tin", 18000, 32000),
        ("Roma VF Determinate Tomato Seeds", "50g pack", 25000, 45000),
        ("Gloria F1 Hybrid Cabbage Seeds", "25g sachet", 35000, 60000),
        ("Red Creole Onion Seeds", "100g tin", 28000, 48000),
        ("California Wonder Green Pepper Seeds", "50g pack", 22000, 38000),
        ("Black Beauty Eggplant Seeds", "50g pack", 15000, 28000),
    ],
    "Fruits": [
        ("Sunrise Solo Pawpaw Seeds", "10g sachet", 30000, 55000),
        ("Sugar Baby Watermelon Seeds", "100g tin", 24000, 42000),
        ("Purple Passion Fruit Grafted Seedlings", "10 seedlings", 25000, 40000),
        ("Hass Avocado Grafted Seedlings", "5 seedlings", 35000, 50000),
        ("Sweet Yellow Melon F1 Seeds", "25g pack", 28000, 46000),
    ],
    "Grains": [
        ("Longe 5 Quality Protein Maize Seed", "10kg bag", 45000, 65000),
        ("Longe 10H Hybrid Maize Seed", "5kg bag", 38000, 52000),
        ("NAROBean 2 Iron-Rich Bush Bean Seed", "10kg bag", 50000, 72000),
        ("NERICA 4 Upland Rice Seed", "10kg bag", 42000, 58000),
        ("Seremi 2 Red Sorghum Seed", "5kg bag", 22000, 35000),
    ],
    "Trees": [
        ("Eucalyptus Grandis Clonal Seedlings", "50 seedlings", 40000, 65000),
        ("Pinus Caribaea Timber Seedlings", "50 seedlings", 45000, 70000),
        ("Grevillea Robusta Agroforestry Seedlings", "25 seedlings", 20000, 35000),
        ("Calliandra Fodder Tree Seedlings", "50 seedlings", 25000, 40000),
        ("Moringa Oleifera Seedlings", "20 seedlings", 18000, 30000),
    ],
    "Flowers": [
        ("African Marigold Pest-Repellent Seeds", "50g pack", 14000, 24000),
        ("Sunbright Ornamental Sunflower Seeds", "100g pack", 16000, 28000),
        ("Zinnia Elegans Cut-Flower Mix Seeds", "25g pack", 15000, 25000),
        ("Pyrethrum Daisy Nursery Seedlings", "30 seedlings", 22000, 36000),
    ],
    "Herbs": [
        ("Sweet Genovese Basil Seeds", "25g sachet", 12000, 22000),
        ("Coriander Dhania Bulk Seeds", "100g pack", 14000, 24000),
        ("Rosemary Rooted Cuttings", "10 pots", 20000, 35000),
        ("Lemon Grass Clumps", "15 slips", 10000, 18000),
    ],
    "Cash crops": [
        ("Robusta Coffee Elite Clonal Plantlets", "20 plantlets", 50000, 80000),
        ("Arabica SL14 Coffee Seedlings", "20 plantlets", 55000, 85000),
        ("Hybrid Cocoa F3 Amazon Seedlings", "15 seedlings", 45000, 70000),
        ("Vanilla Vine Planting Cuttings", "10 cuttings", 60000, 95000),
        ("Giant Sunflower Oilseed Variety", "5kg bag", 32000, 48000),
    ],
    "Tubers": [
        ("NAROCASS 1 Mosaic-Resistant Cassava Cuttings", "100 cuttings", 35000, 55000),
        ("NASPOT 8 Orange-Fleshed Sweet Potato Vines", "1 bag", 25000, 40000),
        ("Victoria Certified Irish Potato Seed Tubers", "50kg bag", 130000, 180000),
        ("White Yam Mini-Setts", "50 setts", 45000, 70000),
    ],
    # TOOLS
    "Hand tools": [
        ("Crocodile Forged Round-Eye Hoe", "piece", 18000, 28000),
        ("Heavy-Duty Carbon Steel Panga", "piece", 12000, 20000),
        ("Bypass Pruning Secateurs", "piece", 22000, 38000),
        ("Four-Prong Digging Fork", "piece", 32000, 48000),
        ("Galvanized Steel Wheelbarrow", "unit", 145000, 210000),
    ],
    "Power tools": [
        ("6.5HP Petrol Brush Cutter & Weeder", "unit", 580000, 780000),
        ("20L Rechargeable Battery Knapsack Sprayer", "unit", 165000, 240000),
        ("Mini Two-Wheel Walking Tiller", "unit", 2400000, 3200000),
        ("Petrol Post-Hole Earth Auger 52cc", "unit", 650000, 890000),
    ],
    "Irrigation": [
        ("2-Inch Petrol Water Transfer Pump", "unit", 520000, 740000),
        ("16L Manual Brass-Lance Knapsack Sprayer", "unit", 75000, 115000),
        ("Layflat PVC Delivery Hose 50m", "roll", 110000, 165000),
        ("Inline Disc Water Filter 1.5 Inch", "unit", 65000, 95000),
    ],
    "Harvesting": [
        ("Heavy-Duty Ventilated Harvest Crates", "5 crates", 85000, 120000),
        ("Telescopic Fruit Picker Pole with Basket", "unit", 55000, 85000),
        ("Serrated Grain Harvesting Sickle", "piece", 10000, 18000),
        ("Hermetic PICS Grain Storage Bags 100kg", "10 bags", 65000, 90000),
    ],
    "Soil preparation": [
        ("Portable Digital Soil pH & Moisture Meter", "unit", 48000, 85000),
        ("Heavy-Duty Steel Garden Rake 16-Teeth", "piece", 20000, 32000),
        ("Ox-Drawn Mouldboard Plough Share", "unit", 190000, 260000),
        ("Soil Auger Core Sampler", "unit", 95000, 140000),
    ],
    "Planting and seeding": [
        ("Manual Hand-Push Row Seed Planter", "unit", 280000, 420000),
        ("128-Cell Nursery Seedling Trays", "10 trays", 35000, 55000),
        ("Dibber & Bulb Transplanter Set", "set", 24000, 38000),
        ("Biodegradable Peat Nursery Pots", "100 pots", 28000, 42000),
    ],
    "Fencing and trellising": [
        ("Barbed Wire 12.5 Gauge 25kg Roll", "roll", 135000, 175000),
        ("Galvanized Chain-Link Fence Mesh 18m", "roll", 180000, 260000),
        ("UV-Stabilized Tomato Trellis Twine 1000m", "spool", 25000, 38000),
        ("Treated Eucalyptus Fencing Poles", "10 poles", 95000, 140000),
    ],
    # FERTILIZERS
    "Organic": [
        ("Pelleted Chicken Manure Organic Fertilizer", "50kg bag", 55000, 80000),
        ("Vermicompost Earthworm Castings", "25kg bag", 45000, 68000),
        ("Neem Cake Organic Soil Conditioner", "25kg bag", 60000, 90000),
        ("Black Soldier Fly Frass Fertilizer", "50kg bag", 50000, 75000),
    ],
    "Inorganic": [
        ("NPK 17-17-17 Balanced Granular Fertilizer", "50kg bag", 135000, 175000),
        ("DAP 18-46-0 Planting Fertilizer", "50kg bag", 145000, 185000),
        ("Urea 46% Nitrogen Top-Dressing", "50kg bag", 120000, 155000),
        ("CAN 26% Calcium Ammonium Nitrate", "50kg bag", 115000, 148000),
        ("MOP Muriate of Potash 0-0-60", "50kg bag", 130000, 168000),
    ],
    "Slow-release": [
        ("Osmocote Controlled-Release 14-14-14", "10kg bag", 140000, 195000),
        ("Polymer-Coated Urea 90-Day Release", "25kg bag", 95000, 130000),
        ("Tree & Orchard Slow-Release Fertilizer Spikes", "20 spikes", 35000, 52000),
    ],
    "Liquid": [
        ("Humic & Fulvic Acid Liquid Soil Booster", "5L jerrycan", 65000, 95000),
        ("Liquid Seaweed Extract Root Stimulator", "1L bottle", 32000, 48000),
        ("Fish Emulsion Organic Liquid Fertilizer", "5L jerrycan", 58000, 85000),
    ],
    "Foliar": [
        ("DI Grow Green Vegetative Foliar Feed", "1L bottle", 28000, 42000),
        ("Wuxal Super 8-8-6 Chelated Foliar Spray", "1L bottle", 35000, 52000),
        ("High-Potassium Flowering & Fruiting Foliar", "1kg pack", 26000, 40000),
    ],
    "Micronutrient": [
        ("Chelated Zinc & Boron Foliar Mix", "1kg pack", 30000, 46000),
        ("Calcium-Magnesium-Boron Anti-Blossom Rot", "1L bottle", 28000, 44000),
        ("Iron EDDHA Chelate for Chlorosis", "500g pack", 42000, 65000),
    ],
    # PESTICIDES
    "Insecticides": [
        ("Cypermethrin 5% EC Broad-Spectrum Insecticide", "1L bottle", 26000, 38000),
        ("Imidacloprid 200 SL Aphid & Whitefly Control", "500ml bottle", 32000, 48000),
        ("Emamectin Benzoate Fall Armyworm Killer", "250ml bottle", 28000, 44000),
        ("Organic Neem Oil Azadirachtin Bio-Insecticide", "1L bottle", 35000, 52000),
    ],
    "Herbicides": [
        ("Glyphosate 480 SL Non-Selective Herbicide", "1L bottle", 22000, 34000),
        ("2,4-D Amine Selective Broadleaf Herbicide", "1L bottle", 24000, 36000),
        ("Atrazine 500 SC Pre-Emergence Maize Herbicide", "1L bottle", 28000, 42000),
        ("Paraquat Fast-Acting Contact Herbicide", "1L bottle", 25000, 38000),
    ],
    "Fungicides": [
        ("Mancozeb 80% WP Contact Fungicide", "1kg pack", 26000, 38000),
        ("Metalaxyl + Mancozeb Late Blight Control", "500g pack", 32000, 48000),
        ("Copper Oxychloride 50% WP Bacterial & Fungal", "1kg pack", 34000, 50000),
        ("Azoxystrobin Systemic Broad-Spectrum Fungicide", "250ml bottle", 45000, 68000),
    ],
    "Rodenticides": [
        ("Bromadiolone Wax Block Rat & Mole Bait", "1kg tub", 30000, 45000),
        ("Zinc Phosphide Grain Rodent Bait", "500g pack", 18000, 28000),
        ("Tamper-Resistant Rodent Bait Station Box", "2 boxes", 35000, 50000),
    ],
    "Nematicides": [
        ("Oxamyl Liquid Soil Nematicide", "1L bottle", 65000, 95000),
        ("Paecilomyces Bio-Nematicide Granules", "1kg pack", 48000, 72000),
        ("Carbofuran Root-Knot Nematode Granules", "2kg pack", 38000, 56000),
    ],
    # IRRIGATION
    "Drip irrigation": [
        ("16mm Drip Tape 30cm Emitter Spacing 1000m", "roll", 260000, 350000),
        ("1-Acre Complete Gravity Drip Kit", "kit", 1150000, 1550000),
        ("Pressure-Compensating Button Drippers 4L/hr", "100 pcs", 32000, 48000),
        ("Drip Off-Take Valves & Grommets Pack", "50 pcs", 28000, 42000),
    ],
    "Sprinkler irrigation": [
        ("Brass Impact Sprinkler Head 3/4 Inch", "piece", 35000, 55000),
        ("Butterfly Micro-Sprinkler Kit with Stakes", "20 units", 48000, 72000),
        ("Rain-Gun Long-Range Field Sprinkler", "unit", 240000, 340000),
    ],
    "Surface irrigation": [
        ("HDPE Furrow Siphon Tubes 2-Inch", "10 tubes", 75000, 110000),
        ("Collapsible Canvas Irrigation Dam Gate", "unit", 95000, 140000),
        ("HDPE Mainline Pipe 63mm PN10", "100m roll", 420000, 560000),
    ],
    "Subsurface irrigation": [
        ("Root-Guard Subsurface Drip Line 500m", "roll", 340000, 460000),
        ("Automatic Air-Release Vacuum Breaker Valve", "piece", 45000, 68000),
        ("Subsurface Moisture Tensiometer Probe", "unit", 110000, 160000),
    ],
    # LIVESTOCK
    "Cattle": [
        ("Dairy Meal High-Yield Concentrate", "70kg bag", 95000, 125000),
        ("Maclik Super Mineral Lick Block", "10kg block", 32000, 45000),
        ("Tick-Greasing Pour-On Acaricide 1L", "1L bottle", 55000, 78000),
        ("Stainless Steel 20L Seamless Milk Can", "unit", 145000, 195000),
    ],
    "Poultry": [
        ("Kuroiler Dual-Purpose Day-Old Chicks", "50 chicks", 165000, 210000),
        ("Layers Mash Complete Poultry Feed", "70kg bag", 110000, 138000),
        ("Automatic Bell Poultry Drinker", "5 drinkers", 45000, 65000),
        ("Infrared Brooder Heat Lamp 250W", "unit", 38000, 55000),
    ],
    "Sheep and goats": [
        ("Boer Cross Breeding Buck Kid", "1 animal", 380000, 550000),
        ("Albendazole 10% Livestock Dewormer", "1L bottle", 34000, 48000),
        ("Hoof Trimming Shears Serrated Blade", "piece", 32000, 48000),
    ],
    "Pigs": [
        ("Large White x Landrace Weaner Piglet", "1 piglet", 160000, 240000),
        ("Pig Grower & Finisher Concentrate", "70kg bag", 98000, 128000),
        ("Stainless Steel Pig Nipple Drinkers", "5 pcs", 30000, 45000),
    ],
    "Aquaculture": [
        ("Sex-Reversed Nile Tilapia Fingerlings", "500 fingerlings", 125000, 175000),
        ("Floating Extruded Fish Feed 3mm 32% Protein", "25kg bag", 95000, 125000),
        ("Dissolved Oxygen & Pond pH Test Kit", "kit", 65000, 95000),
    ],
    # GREENHOUSE
    "Greenhouse structures": [
        ("UV-Stabilized 200-Micron Greenhouse Polythene", "10m x 8m sheet", 380000, 520000),
        ("40-Mesh Anti-Insect Greenhouse Netting", "10m roll", 160000, 230000),
        ("8m x 15m Galvanized Steel Tunnel Frame Kit", "full kit", 4500000, 6200000),
        ("Aluminum Zig-Zag Lock Profile & Spring Wire", "10m set", 55000, 80000),
    ],
    "Climate control systems": [
        ("50% Black Agro Shade Netting 4m Wide", "20m roll", 190000, 260000),
        ("Overhead Micro-Fogger Cooling Nozzle Kit", "20 nozzles", 75000, 110000),
        ("Digital Max/Min Greenhouse Hygrometer", "unit", 42000, 65000),
    ],
    "Hydroponics and aquaponics systems": [
        ("Vertical 6-Tier NFT Hydroponic Tower Kit", "unit", 480000, 680000),
        ("Hydroponic A & B Complete Nutrient Solution", "5L set", 85000, 120000),
        ("Expanded Clay Pebbles Hydroton Growing Media", "25L bag", 55000, 80000),
        ("Digital EC / TDS & pH Water Tester Pen", "unit", 48000, 72000),
    ],
    # EXPERTISE
    "Farm planning and scheduling": [
        ("Seasonal Crop Rotation & Irrigation Layout Plan", "per acre", 120000, 200000),
        ("Comprehensive Soil Lab Analysis & Liming Prescription", "sample", 95000, 150000),
        ("Greenhouse Enterprise Feasibility & Setup Blueprint", "consultation", 250000, 400000),
    ],
    "Crop monitoring and analysis": [
        ("On-Farm Pest & Disease Scouting Audit", "visit", 80000, 140000),
        ("Drone Multispectral NDVI Crop Health Mapping", "per 5 acres", 300000, 480000),
        ("Leaf Tissue Nutrient Deficiency Diagnostic", "test", 110000, 170000),
    ],
    "Livestock management": [
        ("Dairy Herd Vaccination & Breeding Schedule Setup", "visit", 100000, 160000),
        ("Custom Poultry & Pig Feed Formulation Service", "formula", 90000, 150000),
        ("Aquaculture Pond Water Quality & Stocking Audit", "visit", 110000, 180000),
    ],
    "Financial management": [
        ("Agribusiness Gross-Margin & Costing Setup", "session", 100000, 170000),
        ("Bankable Agricultural Loan Proposal Preparation", "document", 250000, 450000),
        ("Farm Inventory & Harvest Record-Keeping Training", "workshop", 120000, 200000),
    ],
}

# Real Ugandan coordinates for realistic Leaflet clustering
UGANDA_HUBS = [
    ("Kampala - Nakawa", 0.3304, 32.6134),
    ("Kampala - Container Village", 0.3125, 32.5825),
    ("Wakiso - Nansana", 0.3652, 32.5284),
    ("Mukono Town", 0.3533, 32.7553),
    ("Jinja - Bugembe", 0.4479, 33.2026),
    ("Masaka - Nyendo", -0.3411, 31.7361),
    ("Mbarara - Kakoba", -0.6072, 30.6545),
    ("Fort Portal - Mpanga", 0.6546, 30.2746),
    ("Gulu Main Market", 2.7724, 32.2881),
    ("Lira - Aduku Road", 2.2499, 32.8998),
    ("Mbale - Industrial Area", 1.0784, 34.1750),
    ("Kayunga Town", 0.7025, 32.8886),
    ("Hoima - Bujumbura", 1.4331, 31.3524),
    ("Soroti Central", 1.7146, 33.6111),
    ("Kabale Town", -1.2486, 29.9899),
]

DEALERSHIP_PREFIXES = [
    "AgroVet", "GreenHarvest", "Nile Valley", "Highland", "Pearl", "Savannah",
    "Victoria", "Equatorial", "Rwenzori", "Elgon", "Kigezi", "Bunyoro",
    "Acholi", "Teso", "Buganda", "Kyoga", "Mpanga", "Sezibwa", "Mabira",
]

DEALERSHIP_SUFFIXES = [
    "Farm Supplies", "Agro-Dealers", "Seed & Input Hub", "Crop Care Ltd",
    "Agricultural Centre", "Inputs & Irrigation", "Livestock & Vet Store",
    "Growers Depot", "Agro Solutions", "Rural Enterprise",
]

BRAND_VARIANTS = [
    "Pro", "Elite", "Plus", "Select", "Standard", "FarmPack", "Max", "Gold", "Eco", "Prime"
]


def jitter_coords(lat: float, lng: float, spread: float = 0.045):
    return (
        Decimal(str(round(lat + random.uniform(-spread, spread), 6))),
        Decimal(str(round(lng + random.uniform(-spread, spread), 6))),
    )


class Command(BaseCommand):
    help = "Seeds a massive, realistic agricultural marketplace dataset for Leaflet & React."

    def add_arguments(self, parser):
        parser.add_argument(
            "--flush",
            action="store_true",
            help="Delete existing marketplace data before seeding.",
        )
        parser.add_argument(
            "--dealerships",
            type=int,
            default=55,
            help="Total dealerships to generate (default: 55).",
        )
        parser.add_argument(
            "--farmers",
            type=int,
            default=150,
            help="Total farmers to generate (default: 150).",
        )
        parser.add_argument(
            "--products",
            type=int,
            default=2500,
            help="Total products to generate (default: 2500).",
        )
        parser.add_argument(
            "--orders",
            type=int,
            default=1200,
            help="Total orders to generate (default: 1200).",
        )

    def handle(self, *args, **options):
        if options["flush"]:
            self.stdout.write(self.style.WARNING("Flushing existing data..."))
            Delivery.objects.all().delete()
            OrderItem.objects.all().delete()
            Order.objects.all().delete()
            PaymentMethod.objects.all().delete()
            Product.objects.all().delete()
            Verification.objects.all().delete()
            Dealership.objects.all().delete()
            Category.objects.all().delete()
            Farmer.objects.all().delete()
            Dealer.objects.all().delete()
            AdminProfile.objects.all().delete()
            User.objects.filter(is_superuser=False).delete()

        # 1. Admin User
        admin_user, created = User.objects.get_or_create(
            username="admin_ops",
            defaults={
                "email": "admin@agrohub.ug",
                "phone_number": "+256700000001",
                "role": User.Role.ADMIN,
                "first_name": "Operations",
                "last_name": "Admin",
                "is_staff": True,
            },
        )
        if created:
            admin_user.set_password("admin123")
            admin_user.save()
        admin_profile, _ = AdminProfile.objects.get_or_create(user=admin_user)

        # 2. Categories & Subcategories
        self.stdout.write("Seeding categories and subcategories...")
        subcategory_objs = []
        for cat_data in CATEGORIES_DATA:
            parent_cat, _ = Category.objects.get_or_create(
                name=cat_data["label"],
                parent=None,
                defaults={
                    "slug": slugify(cat_data["label"]),
                    "search_term": cat_data["searchTerm"],
                    "icon_name": cat_data["icon"],
                },
            )
            for sub_name in cat_data["subcategories"]:
                sub_cat, _ = Category.objects.get_or_create(
                    name=sub_name,
                    parent=parent_cat,
                    defaults={
                        "slug": slugify(f"{cat_data['label']}-{sub_name}"),
                        "search_term": sub_name.lower(),
                        "icon_name": cat_data["icon"],
                    },
                )
                subcategory_objs.append(sub_cat)

        self.stdout.write(
            self.style.SUCCESS(f"Seeded {Category.objects.count()} total categories/subcategories.")
        )

        # 3. Dealers, Dealerships & Verifications
        num_dealerships = options["dealerships"]
        self.stdout.write(f"Seeding {num_dealerships} dealers and dealerships...")
        dummy_doc = ContentFile(b"%PDF-1.4\n%Mock Business Registration Certificate\n", name="reg_cert.pdf")
        active_dealerships = []

        for i in range(num_dealerships):
            hub_name, hub_lat, hub_lng = random.choice(UGANDA_HUBS)
            lat, lng = jitter_coords(hub_lat, hub_lng, spread=0.035)
            username = f"dealer_{i+1:03d}"

            user, u_created = User.objects.get_or_create(
                username=username,
                defaults={
                    "email": f"{username}@agrohub.ug",
                    "phone_number": f"+25677{1000000 + i}",
                    "role": User.Role.DEALER,
                    "first_name": random.choice(["Samuel", "Grace", "Brian", "Sarah", "David", "Esther", "Peter", "Ruth"]),
                    "last_name": random.choice(["Mukasa", "Namukasa", "Okello", "Tumusiime", "Wanyama", "Kato", "Nambi", "Byaruhanga"]),
                },
            )
            if u_created:
                user.set_password("dealer123")
                user.save()

            dealer, _ = Dealer.objects.get_or_create(
                user=user,
                defaults={"national_id_number": f"CM{random.randint(80, 99)}0{random.randint(1000000, 9999999)}PE"},
            )

            shop_name = f"{random.choice(DEALERSHIP_PREFIXES)} {random.choice(DEALERSHIP_SUFFIXES)} #{i+1}"
            dealership, d_created = Dealership.objects.get_or_create(
                dealer=dealer,
                defaults={
                    "name": shop_name,
                    "description": f"Authorized supplier of certified agricultural inputs, tools, and advisory in {hub_name}.",
                    "license_number": f"MAAIF-UG-2026-{10000 + i}",
                    "registration_document": dummy_doc,
                    "latitude": lat,
                    "longitude": lng,
                    "location_label": hub_name,
                },
            )

            if d_created:
                # 82% Approved, 12% Pending, 6% Rejected
                roll = random.random()
                if roll < 0.82:
                    v_status = Verification.Status.APPROVED
                    notes = "Documents and MAAIF agro-input license verified."
                    reviewed_by = admin_profile
                    reviewed_at = timezone.now()
                elif roll < 0.94:
                    v_status = Verification.Status.PENDING
                    notes = ""
                    reviewed_by = None
                    reviewed_at = None
                else:
                    v_status = Verification.Status.REJECTED
                    notes = "Uploaded license scan is illegible. Please re-upload a clear copy."
                    reviewed_by = admin_profile
                    reviewed_at = timezone.now()

                Verification.objects.create(
                    dealership=dealership,
                    status=v_status,
                    admin_notes=notes,
                    reviewed_by=reviewed_by,
                    reviewed_at=reviewed_at,
                )

            dealership.refresh_from_db()
            if dealership.is_active:
                active_dealerships.append(dealership)

        self.stdout.write(
            self.style.SUCCESS(f"Seeded {len(active_dealerships)} active verified dealerships.")
        )

        # 4. Farmers
        num_farmers = options["farmers"]
        self.stdout.write(f"Seeding {num_farmers} farmers...")
        farmers = []
        for i in range(num_farmers):
            hub_name, hub_lat, hub_lng = random.choice(UGANDA_HUBS)
            lat, lng = jitter_coords(hub_lat, hub_lng, spread=0.06)
            username = f"farmer_{i+1:03d}"

            user, u_created = User.objects.get_or_create(
                username=username,
                defaults={
                    "email": f"{username}@farm.ug",
                    "phone_number": f"+25675{2000000 + i}",
                    "role": User.Role.FARMER,
                    "first_name": random.choice(["Joseph", "Florence", "Moses", "Prossy", "Ivan", "Allen", "Denis", "Janet"]),
                    "last_name": random.choice(["Ssemakula", "Nabirye", "Opio", "Asiimwe", "Muwonge", "Akello", "Kiggundu", "Nuwagaba"]),
                },
            )
            if u_created:
                user.set_password("farmer123")
                user.save()

            farmer, _ = Farmer.objects.get_or_create(
                user=user,
                defaults={
                    "farm_name": f"{user.last_name} Mixed Farm {i+1}",
                    "latitude": lat,
                    "longitude": lng,
                    "location_label": f"{hub_name} Outskirts",
                },
            )
            farmers.append(farmer)

        # 5. Bulk Products (2,500+ across all 42 subcategories)
        num_products = options["products"]
        self.stdout.write(f"Bulk-creating {num_products} products across all subcategories...")
        products_to_create = []

        for i in range(num_products):
            sub_cat = subcategory_objs[i % len(subcategory_objs)]
            templates = CATALOG_TEMPLATES.get(sub_cat.name)
            base_name, unit, min_p, max_p = random.choice(templates)
            variant = random.choice(BRAND_VARIANTS)
            dealership = random.choice(active_dealerships)
            price = Decimal(random.randrange(min_p, max_p + 1000, 1000))

            products_to_create.append(
                Product(
                    id=uuid.uuid4(),
                    dealership=dealership,
                    category=sub_cat,
                    name=f"{base_name} ({variant})",
                    description=f"High-grade {base_name.lower()} supplied by {dealership.name} in {dealership.location_label}. Suitable for commercial and smallholder farms.",
                    price=price,
                    unit=unit,
                    stock_quantity=random.randint(5, 300),
                    is_available=random.random() > 0.04,
                )
            )

        Product.objects.bulk_create(products_to_create, batch_size=500)
        all_products = list(Product.objects.filter(is_available=True).select_related("dealership"))
        self.stdout.write(self.style.SUCCESS(f"Inserted {len(products_to_create)} products."))

        # 6. Bulk Orders, Payments, OrderItems & Deliveries
        num_orders = options["orders"]
        self.stdout.write(f"Bulk-creating {num_orders} multi-dealer orders & deliveries...")

        payments_batch = []
        orders_batch = []
        order_items_batch = []
        deliveries_batch = []

        for i in range(num_orders):
            farmer = random.choice(farmers)
            fulfillment = random.choices(
                [Order.FulfillmentType.DELIVERY, Order.FulfillmentType.PICKUP],
                weights=[0.72, 0.28],
            )[0]
            pay_method_type = random.choices(
                [PaymentMethod.MethodType.MOMO, PaymentMethod.MethodType.CASH],
                weights=[0.65, 0.35],
            )[0]
            pay_status = random.choices(
                [PaymentMethod.PaymentStatus.COMPLETED, PaymentMethod.PaymentStatus.PENDING],
                weights=[0.75, 0.25],
            )[0]

            payment = PaymentMethod(
                id=uuid.uuid4(),
                method=pay_method_type,
                status=pay_status,
                payer_phone=farmer.user.phone_number if pay_method_type == PaymentMethod.MethodType.MOMO else "",
                transaction_reference=f"TXN-{uuid.uuid4().hex[:10].upper()}" if pay_status == PaymentMethod.PaymentStatus.COMPLETED else "",
                paid_at=timezone.now() if pay_status == PaymentMethod.PaymentStatus.COMPLETED else None,
            )
            payments_batch.append(payment)

            order = Order(
                id=uuid.uuid4(),
                farmer=farmer,
                payment=payment,
                fulfillment_type=fulfillment,
                total_amount=Decimal("0.00"),
                notes=random.choice(["", "Call upon arrival at the main gate.", "Morning delivery preferred.", ""]),
            )

            # 1 to 4 items per order (frequently spanning multiple dealerships)
            chosen_products = random.sample(all_products, k=random.randint(1, 4))
            order_total = Decimal("0.00")

            for prod in chosen_products:
                qty = random.randint(1, 6)
                item_status = random.choices(
                    [
                        OrderItem.Status.FULFILLED,
                        OrderItem.Status.ACCEPTED,
                        OrderItem.Status.PENDING,
                        OrderItem.Status.REJECTED,
                    ],
                    weights=[0.40, 0.30, 0.22, 0.08],
                )[0]

                order_item = OrderItem(
                    id=uuid.uuid4(),
                    order=order,
                    product=prod,
                    dealership=prod.dealership,
                    quantity=qty,
                    unit_price=prod.price,
                    status=item_status,
                )
                order_items_batch.append(order_item)
                order_total += prod.price * qty

                # Only create Delivery tracking if DELIVERY and item is ACCEPTED or FULFILLED
                if fulfillment == Order.FulfillmentType.DELIVERY and item_status in [
                    OrderItem.Status.ACCEPTED,
                    OrderItem.Status.FULFILLED,
                ]:
                    if item_status == OrderItem.Status.FULFILLED:
                        d_status = Delivery.TrackingStatus.DELIVERED
                        cur_lat, cur_lng = farmer.latitude, farmer.longitude
                    else:
                        d_status = random.choice([
                            Delivery.TrackingStatus.PREPARING,
                            Delivery.TrackingStatus.IN_TRANSIT,
                        ])
                        # Midpoint coordinate between dealership and farmer for live Leaflet pin
                        cur_lat = (prod.dealership.latitude + farmer.latitude) / Decimal("2")
                        cur_lng = (prod.dealership.longitude + farmer.longitude) / Decimal("2")

                    deliveries_batch.append(
                        Delivery(
                            id=uuid.uuid4(),
                            order_item=order_item,
                            dropoff_latitude=farmer.latitude,
                            dropoff_longitude=farmer.longitude,
                            dropoff_label=farmer.location_label,
                            current_latitude=cur_lat,
                            current_longitude=cur_lng,
                            status=d_status,
                        )
                    )

            order.total_amount = order_total
            orders_batch.append(order)

        with transaction.atomic():
            PaymentMethod.objects.bulk_create(payments_batch, batch_size=500)
            Order.objects.bulk_create(orders_batch, batch_size=500)
            OrderItem.objects.bulk_create(order_items_batch, batch_size=500)
            Delivery.objects.bulk_create(deliveries_batch, batch_size=500)

        self.stdout.write(
            self.style.SUCCESS(
                f"Done! Created {len(orders_batch)} orders, {len(order_items_batch)} order items, "
                f"and {len(deliveries_batch)} live delivery tracks."
            )
        )
        self.stdout.write(
            self.style.NOTICE(
                "Test credentials:\n"
                "  Admin:  admin_ops  / admin123\n"
                "  Dealer: dealer_001 / dealer123\n"
                "  Farmer: farmer_001 / farmer123"
            )
        )