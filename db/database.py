"""
SQLite Database Layer for LUXE. Fashion E-Commerce Storefront
"""
import hashlib
import json
import os
import secrets
import sqlite3
from datetime import datetime, timedelta

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB_PATH = os.path.join(BASE_DIR, "db", "luxe.db")


def get_conn():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def hash_password(password: str, salt: str | None = None) -> str:
    if salt is None:
        salt = secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120_000)
    return f"{salt}${dk.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        salt, expected = stored_hash.split("$", 1)
        return secrets.compare_digest(hash_password(password, salt), stored_hash)
    except Exception:
        return False


SEED_PRODUCTS = [
    {
        "id": "womens-trench-coat",
        "name": "Women's Trench Coat",
        "category": "Women",
        "price": 3499,
        "old_price": 4999,
        "rating": 4.7,
        "reviews_count": 2,
        "stock": 18,
        "colors": [{"name": "Beige", "hex": "#c9a98a"}, {"name": "Black", "hex": "#111111"}],
        "sizes": ["S", "M", "L", "XL"],
        "image": "images/prod-trench-coat.jpg",
        "gallery": [
            "images/prod-trench-coat.jpg",
            "images/cat-women.jpg",
            "images/hero-1.jpg",
            "images/banner-winter.jpg",
        ],
        "description": "A timeless trench coat crafted for modern elegance and everyday comfort.",
        "details": "Double-breasted front, storm flap, adjustable waist belt, and breathable cotton-twill lining.",
        "is_new": 1,
        "is_winter": 1,
        "popularity": 100,
        "created_at": 15,
    },
    {
        "id": "mens-classic-shirt",
        "name": "Men's Classic Shirt",
        "category": "Men",
        "price": 1999,
        "old_price": 2499,
        "rating": 4.6,
        "reviews_count": 1,
        "stock": 24,
        "colors": [
            {"name": "Black", "hex": "#111111"},
            {"name": "Beige", "hex": "#ede6dc"},
            {"name": "Slate", "hex": "#7d8494"},
        ],
        "sizes": ["S", "M", "L", "XL"],
        "image": "images/prod-mens-shirt.jpg",
        "gallery": [
            "images/prod-mens-shirt.jpg",
            "images/prod-folded-shirts.jpg",
            "images/cat-men.jpg",
            "images/prod-plaid-blazer.jpg",
        ],
        "description": "A crisp tailored cotton-linen button-down shirt designed for effortless day-to-evening versatility.",
        "details": "100% breathable combed cotton-linen blend. Slim tailored fit with mother-of-pearl buttons.",
        "is_new": 0,
        "is_winter": 0,
        "popularity": 96,
        "created_at": 10,
    },
    {
        "id": "mens-hoodie",
        "name": "Men's Taupe Hoodie",
        "category": "Men",
        "price": 2499,
        "old_price": None,
        "rating": 4.8,
        "reviews_count": 1,
        "stock": 20,
        "colors": [
            {"name": "Beige", "hex": "#a9927d"},
            {"name": "Black", "hex": "#111111"},
            {"name": "Slate", "hex": "#7d8494"},
        ],
        "sizes": ["S", "M", "L", "XL"],
        "image": "images/prod-mens-hoodie.jpg",
        "gallery": [
            "images/prod-mens-hoodie.jpg",
            "images/prod-mens-sweater.jpg",
            "images/cat-men.jpg",
            "images/prod-mens-jacket.jpg",
        ],
        "description": "Heavyweight 420 GSM organic French terry hoodie with a clean minimal drape and dropped shoulders.",
        "details": "100% organic cotton, double-lined hood, ribbed cuffs, and concealed kangaroo pocket.",
        "is_new": 1,
        "is_winter": 1,
        "popularity": 94,
        "created_at": 14,
    },
    {
        "id": "womens-ribbed-knit",
        "name": "Oatmeal Ribbed Turtleneck",
        "category": "Women",
        "price": 2299,
        "old_price": 2999,
        "rating": 4.8,
        "reviews_count": 1,
        "stock": 14,
        "colors": [{"name": "Beige", "hex": "#d5b393"}, {"name": "Black", "hex": "#111111"}],
        "sizes": ["S", "M", "L", "XL"],
        "image": "images/banner-winter.jpg",
        "gallery": [
            "images/banner-winter.jpg",
            "images/cat-women.jpg",
            "images/prod-trench-coat.jpg",
            "images/hero-3.jpg",
        ],
        "description": "Plush ribbed-knit turtleneck sweater spun from a warm wool-cashmere blend for crisp winter days.",
        "details": "80% extra-fine merino wool, 20% cashmere. Relaxed fit with fold-over rib collar.",
        "is_new": 1,
        "is_winter": 1,
        "popularity": 92,
        "created_at": 13,
    },
    {
        "id": "womens-ivory-blazer",
        "name": "Women's Ivory Blazer",
        "category": "Women",
        "price": 4499,
        "old_price": 5999,
        "rating": 4.9,
        "reviews_count": 1,
        "stock": 12,
        "colors": [{"name": "Beige", "hex": "#ebe2d5"}, {"name": "Black", "hex": "#111111"}],
        "sizes": ["S", "M", "L", "XL"],
        "image": "images/cat-women.jpg",
        "gallery": [
            "images/cat-women.jpg",
            "images/prod-trench-coat.jpg",
            "images/banner-winter.jpg",
            "images/hero-2.jpg",
        ],
        "description": "Single-breasted tailored ivory blazer with crisp notch lapels and fluid crepe lining.",
        "details": "Virgin wool blend with soft structured shoulders and single horn button.",
        "is_new": 1,
        "is_winter": 0,
        "popularity": 95,
        "created_at": 12,
    },
    {
        "id": "mens-ivory-sweatshirt",
        "name": "Ivory Crewneck Sweatshirt",
        "category": "Men",
        "price": 2199,
        "old_price": 2799,
        "rating": 4.7,
        "reviews_count": 1,
        "stock": 22,
        "colors": [
            {"name": "Beige", "hex": "#ede6dc"},
            {"name": "Slate", "hex": "#7d8494"},
            {"name": "Black", "hex": "#111111"},
        ],
        "sizes": ["S", "M", "L", "XL"],
        "image": "images/prod-mens-sweater.jpg",
        "gallery": [
            "images/prod-mens-sweater.jpg",
            "images/prod-mens-hoodie.jpg",
            "images/cat-men.jpg",
            "images/prod-mens-shirt.jpg",
        ],
        "description": "Clean-cut brushed fleece crewneck sweatshirt designed for crisp weekend layering.",
        "details": "100% ring-spun cotton fleece with structured rib trim.",
        "is_new": 0,
        "is_winter": 1,
        "popularity": 89,
        "created_at": 11,
    },
    {
        "id": "mens-leather-jacket",
        "name": "Men's Leather Jacket",
        "category": "Men",
        "price": 5499,
        "old_price": 6999,
        "rating": 4.9,
        "reviews_count": 1,
        "stock": 9,
        "colors": [{"name": "Black", "hex": "#111111"}],
        "sizes": ["M", "L", "XL"],
        "image": "images/prod-mens-jacket.jpg",
        "gallery": [
            "images/prod-mens-jacket.jpg",
            "images/cat-men.jpg",
            "images/prod-mens-shirt.jpg",
            "images/prod-mens-hoodie.jpg",
        ],
        "description": "Classic matte-black moto leather jacket with asymmetric zip hardware and belted hem.",
        "details": "Supple full-grain leather with satin-twill interior lining and internal welt pocket.",
        "is_new": 0,
        "is_winter": 1,
        "popularity": 93,
        "created_at": 9,
    },
    {
        "id": "terracotta-bomber",
        "name": "Terracotta Bomber Jacket",
        "category": "Women",
        "price": 3299,
        "old_price": 4199,
        "rating": 4.5,
        "reviews_count": 1,
        "stock": 15,
        "colors": [{"name": "Coral", "hex": "#b86b52"}, {"name": "Black", "hex": "#111111"}],
        "sizes": ["S", "M", "L"],
        "image": "images/prod-terracotta-bomber.jpg",
        "gallery": [
            "images/prod-terracotta-bomber.jpg",
            "images/prod-trench-coat.jpg",
            "images/cat-women.jpg",
            "images/hero-2.jpg",
        ],
        "description": "Lightweight satin-matte utility bomber jacket in warm terracotta with ribbed trims.",
        "details": "Water-repellent nylon shell with sleeve zip pocket and brushed metal zipper.",
        "is_new": 0,
        "is_winter": 1,
        "popularity": 86,
        "created_at": 8,
    },
    {
        "id": "mens-plaid-blazer",
        "name": "Tailored Plaid Blazer",
        "category": "Men",
        "price": 5999,
        "old_price": 7499,
        "rating": 4.8,
        "reviews_count": 1,
        "stock": 10,
        "colors": [{"name": "Slate", "hex": "#3e5975"}, {"name": "Black", "hex": "#111111"}],
        "sizes": ["M", "L", "XL"],
        "image": "images/prod-plaid-blazer.jpg",
        "gallery": [
            "images/prod-plaid-blazer.jpg",
            "images/prod-mens-shirt.jpg",
            "images/prod-folded-shirts.jpg",
            "images/cat-men.jpg",
        ],
        "description": "Sharp heritage windowpane wool blazer tailored for formal occasions and smart layering.",
        "details": "100% Italian wool suiting with working cuff buttons and breathable Bemberg lining.",
        "is_new": 0,
        "is_winter": 1,
        "popularity": 84,
        "created_at": 7,
    },
    {
        "id": "poplin-shirt-trio",
        "name": "Poplin Dress Shirt",
        "category": "Men",
        "price": 2499,
        "old_price": 2999,
        "rating": 4.6,
        "reviews_count": 1,
        "stock": 19,
        "colors": [
            {"name": "Beige", "hex": "#ede6dc"},
            {"name": "Slate", "hex": "#434c63"},
            {"name": "Coral", "hex": "#732d38"},
        ],
        "sizes": ["S", "M", "L", "XL"],
        "image": "images/prod-folded-shirts.jpg",
        "gallery": [
            "images/prod-folded-shirts.jpg",
            "images/prod-mens-shirt.jpg",
            "images/prod-plaid-blazer.jpg",
            "images/cat-men.jpg",
        ],
        "description": "Crisp 2-ply long-staple cotton poplin dress shirt with spread collar and mitered cuffs.",
        "details": "Wrinkle-resistant finish, tailored silhouette, and subtle micro-weave texture.",
        "is_new": 0,
        "is_winter": 0,
        "popularity": 83,
        "created_at": 6,
    },
    {
        "id": "tan-calfskin-handbag",
        "name": "Tan Calfskin Handbag",
        "category": "Accessories",
        "price": 3899,
        "old_price": 4899,
        "rating": 4.9,
        "reviews_count": 1,
        "stock": 11,
        "colors": [{"name": "Beige", "hex": "#c49a6c"}, {"name": "Black", "hex": "#111111"}],
        "sizes": ["One Size"],
        "image": "images/cat-accessories.jpg",
        "gallery": [
            "images/cat-accessories.jpg",
            "images/prod-leather-satchel.jpg",
            "images/prod-canvas-tote.jpg",
            "images/prod-sunglasses.jpg",
        ],
        "description": "Structured top-handle handbag crafted in pebbled calfskin leather with a brushed gold clasp.",
        "details": "Includes detachable crossbody strap, suede-lined interior, and protective dust bag.",
        "is_new": 0,
        "is_winter": 0,
        "popularity": 93,
        "created_at": 5,
    },
    {
        "id": "pebbled-grey-satchel",
        "name": "Pebbled Grey Satchel",
        "category": "Accessories",
        "price": 3499,
        "old_price": 4299,
        "rating": 4.7,
        "reviews_count": 1,
        "stock": 13,
        "colors": [{"name": "Slate", "hex": "#8e8c91"}, {"name": "Beige", "hex": "#c49a6c"}],
        "sizes": ["One Size"],
        "image": "images/prod-leather-satchel.jpg",
        "gallery": [
            "images/prod-leather-satchel.jpg",
            "images/cat-accessories.jpg",
            "images/prod-canvas-tote.jpg",
            "images/prod-sunglasses.jpg",
        ],
        "description": "Compact twin-buckle crossbody satchel in grained leather with polished gold hardware.",
        "details": "Adjustable shoulder strap, magnetic snap straps, and interior zip divider.",
        "is_new": 0,
        "is_winter": 0,
        "popularity": 85,
        "created_at": 4,
    },
    {
        "id": "minimalist-sunglasses",
        "name": "Minimalist Gold Sunglasses",
        "category": "Accessories",
        "price": 2199,
        "old_price": 2799,
        "rating": 4.8,
        "reviews_count": 1,
        "stock": 28,
        "colors": [{"name": "Beige", "hex": "#c9a875"}, {"name": "Black", "hex": "#111111"}],
        "sizes": ["One Size"],
        "image": "images/prod-sunglasses.jpg",
        "gallery": [
            "images/prod-sunglasses.jpg",
            "images/hero-1.jpg",
            "images/cat-accessories.jpg",
            "images/prod-silk-scarf.jpg",
        ],
        "description": "Hand-polished lightweight gold-tone wire frames with polarized UV400 green-slate lenses.",
        "details": "Includes hard protective travel case and microfiber cleaning cloth.",
        "is_new": 0,
        "is_winter": 0,
        "popularity": 88,
        "created_at": 3,
    },
    {
        "id": "woven-fringe-scarf",
        "name": "Woven Fringe Scarf",
        "category": "Accessories",
        "price": 1699,
        "old_price": 2199,
        "rating": 4.6,
        "reviews_count": 1,
        "stock": 30,
        "colors": [{"name": "Coral", "hex": "#8e404a"}, {"name": "Black", "hex": "#111111"}],
        "sizes": ["One Size"],
        "image": "images/prod-silk-scarf.jpg",
        "gallery": [
            "images/prod-silk-scarf.jpg",
            "images/cat-accessories.jpg",
            "images/prod-sunglasses.jpg",
            "images/prod-canvas-tote.jpg",
        ],
        "description": "Textured multi-stripe modal-silk wrap scarf finished with hand-knotted fringe edges.",
        "details": "Dimensions: 190cm x 70cm. Soft drape suitable across all seasons.",
        "is_new": 0,
        "is_winter": 1,
        "popularity": 82,
        "created_at": 2,
    },
    {
        "id": "minimalist-canvas-tote",
        "name": "Minimalist Canvas Tote",
        "category": "Accessories",
        "price": 1499,
        "old_price": None,
        "rating": 4.5,
        "reviews_count": 1,
        "stock": 35,
        "colors": [{"name": "Beige", "hex": "#b89065"}],
        "sizes": ["One Size"],
        "image": "images/prod-canvas-tote.jpg",
        "gallery": [
            "images/prod-canvas-tote.jpg",
            "images/cat-accessories.jpg",
            "images/prod-leather-satchel.jpg",
            "images/prod-silk-scarf.jpg",
        ],
        "description": "Structured heavyweight organic cotton-kraft carryall tote with reinforced webbing handles.",
        "details": "Fits a 15-inch laptop with reinforced box base and inner key loop.",
        "is_new": 0,
        "is_winter": 0,
        "popularity": 80,
        "created_at": 1,
    },
]


def init_db():
    with get_conn() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                phone TEXT DEFAULT '',
                password_hash TEXT NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS sessions (
                token TEXT PRIMARY KEY,
                user_id INTEGER NOT NULL,
                expires_at TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS products (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                category TEXT NOT NULL,
                price INTEGER NOT NULL,
                old_price INTEGER,
                rating REAL NOT NULL DEFAULT 4.5,
                reviews_count INTEGER NOT NULL DEFAULT 0,
                stock INTEGER NOT NULL DEFAULT 15,
                colors_json TEXT NOT NULL,
                sizes_json TEXT NOT NULL,
                image TEXT NOT NULL,
                gallery_json TEXT NOT NULL,
                description TEXT NOT NULL,
                details TEXT NOT NULL,
                is_new INTEGER NOT NULL DEFAULT 0,
                is_winter INTEGER NOT NULL DEFAULT 0,
                popularity INTEGER NOT NULL DEFAULT 50,
                created_at INTEGER NOT NULL DEFAULT 1
            );

            CREATE TABLE IF NOT EXISTS product_reviews (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                product_id TEXT NOT NULL,
                user_name TEXT NOT NULL,
                rating INTEGER NOT NULL,
                comment TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS cart_items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                owner_key TEXT NOT NULL,
                product_id TEXT NOT NULL,
                size TEXT NOT NULL,
                color TEXT NOT NULL,
                qty INTEGER NOT NULL DEFAULT 1,
                updated_at TEXT NOT NULL,
                UNIQUE(owner_key, product_id, size, color),
                FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS wishlist_items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                owner_key TEXT NOT NULL,
                product_id TEXT NOT NULL,
                created_at TEXT NOT NULL,
                UNIQUE(owner_key, product_id),
                FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS addresses (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                name TEXT NOT NULL,
                street TEXT NOT NULL,
                city TEXT NOT NULL,
                zip TEXT NOT NULL,
                phone TEXT DEFAULT '',
                is_default INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS orders (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                order_code TEXT NOT NULL UNIQUE,
                user_id INTEGER NOT NULL,
                date_label TEXT NOT NULL,
                status TEXT NOT NULL,
                payment_method TEXT NOT NULL,
                delivery_method TEXT NOT NULL,
                shipping_address_json TEXT NOT NULL,
                promo_code TEXT DEFAULT '',
                subtotal INTEGER NOT NULL,
                discount INTEGER NOT NULL DEFAULT 0,
                shipping_fee INTEGER NOT NULL DEFAULT 0,
                total INTEGER NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS order_items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                order_id INTEGER NOT NULL,
                product_id TEXT NOT NULL,
                product_name TEXT NOT NULL,
                image TEXT NOT NULL,
                size TEXT NOT NULL,
                color TEXT NOT NULL,
                unit_price INTEGER NOT NULL,
                qty INTEGER NOT NULL,
                FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS promo_codes (
                code TEXT PRIMARY KEY,
                discount_percent INTEGER NOT NULL,
                min_order INTEGER NOT NULL DEFAULT 0,
                active INTEGER NOT NULL DEFAULT 1
            );

            CREATE TABLE IF NOT EXISTS newsletter_subscribers (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                email TEXT NOT NULL UNIQUE,
                created_at TEXT NOT NULL
            );
            """
        )

        # Seed products
        if conn.execute("SELECT COUNT(*) FROM products").fetchone()[0] == 0:
            for p in SEED_PRODUCTS:
                conn.execute(
                    """
                    INSERT INTO products (
                        id, name, category, price, old_price, rating, reviews_count, stock,
                        colors_json, sizes_json, image, gallery_json, description, details,
                        is_new, is_winter, popularity, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        p["id"],
                        p["name"],
                        p["category"],
                        p["price"],
                        p["old_price"],
                        p["rating"],
                        p["reviews_count"],
                        p["stock"],
                        json.dumps(p["colors"]),
                        json.dumps(p["sizes"]),
                        p["image"],
                        json.dumps(p["gallery"]),
                        p["description"],
                        p["details"],
                        p["is_new"],
                        p["is_winter"],
                        p["popularity"],
                        p["created_at"],
                    ),
                )

        # Seed initial reviews
        if conn.execute("SELECT COUNT(*) FROM product_reviews").fetchone()[0] == 0:
            now_str = datetime.utcnow().strftime("%d %b %Y")
            seed_reviews = [
                ("womens-trench-coat", "Meera S.", 5, "Tailoring and fabric drape feel genuinely luxurious. Warm camel tone goes with everything.", now_str),
                ("womens-trench-coat", "Aarav M.", 4, "Bought this as a gift — great structured shoulders and crisp twill finish.", now_str),
                ("mens-classic-shirt", "Rohan K.", 5, "Breathable linen-cotton blend that keeps its sharp shape all day.", now_str),
                ("mens-hoodie", "Kabir V.", 5, "Heavyweight French terry feels substantial without being stiff.", now_str),
            ]
            for pid, author, rating, comment, dt in seed_reviews:
                conn.execute(
                    "INSERT INTO product_reviews (product_id, user_name, rating, comment, created_at) VALUES (?, ?, ?, ?, ?)",
                    (pid, author, rating, comment, dt),
                )

        # Seed promo codes
        conn.execute(
            "INSERT OR IGNORE INTO promo_codes (code, discount_percent, min_order, active) VALUES (?, ?, ?, ?)",
            ("LUXE10", 10, 0, 1),
        )
        conn.execute(
            "INSERT OR IGNORE INTO promo_codes (code, discount_percent, min_order, active) VALUES (?, ?, ?, ?)",
            ("WELCOME15", 15, 2999, 1),
        )

        # Seed demo user + address + sample delivered order
        if conn.execute("SELECT COUNT(*) FROM users").fetchone()[0] == 0:
            now_iso = datetime.utcnow().isoformat()
            cur = conn.execute(
                "INSERT INTO users (name, email, phone, password_hash, created_at) VALUES (?, ?, ?, ?, ?)",
                ("John Doe", "john.doe@luxe.com", "+91 98765 43210", hash_password("password123"), now_iso),
            )
            uid = cur.lastrowid
            addr = {
                "name": "John Doe",
                "street": "123 Fashion Street, Connaught Place",
                "city": "New Delhi",
                "zip": "110001",
                "phone": "+91 98765 43210",
            }
            conn.execute(
                "INSERT INTO addresses (user_id, name, street, city, zip, phone, is_default, created_at) VALUES (?, ?, ?, ?, ?, ?, 1, ?)",
                (uid, addr["name"], addr["street"], addr["city"], addr["zip"], addr["phone"], now_iso),
            )
            ord_cur = conn.execute(
                """
                INSERT INTO orders (
                    order_code, user_id, date_label, status, payment_method, delivery_method,
                    shipping_address_json, promo_code, subtotal, discount, shipping_fee, total, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    "LUXE001234",
                    uid,
                    "12 Jan 2025",
                    "Delivered",
                    "Credit Card •••• 4242",
                    "Standard Delivery (3–5 days)",
                    json.dumps(addr),
                    "",
                    3499,
                    0,
                    0,
                    3499,
                    now_iso,
                ),
            )
            oid = ord_cur.lastrowid
            conn.execute(
                """
                INSERT INTO order_items (order_id, product_id, product_name, image, size, color, unit_price, qty)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (oid, "womens-trench-coat", "Women's Trench Coat", "images/prod-trench-coat.jpg", "M", "Beige", 3499, 1),
            )

        conn.commit()


def row_to_product(row):
    return {
        "id": row["id"],
        "name": row["name"],
        "category": row["category"],
        "price": row["price"],
        "oldPrice": row["old_price"],
        "rating": row["rating"],
        "reviews": row["reviews_count"],
        "stock": row["stock"],
        "colors": json.loads(row["colors_json"]),
        "sizes": json.loads(row["sizes_json"]),
        "image": row["image"],
        "gallery": json.loads(row["gallery_json"]),
        "description": row["description"],
        "details": row["details"],
        "isNew": bool(row["is_new"]),
        "isWinter": bool(row["is_winter"]),
        "popularity": row["popularity"],
        "createdAt": row["created_at"],
    }


def create_session(conn, user_id: int) -> str:
    token = secrets.token_urlsafe(32)
    now = datetime.utcnow()
    expires = now + timedelta(days=14)
    conn.execute(
        "INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)",
        (token, user_id, expires.isoformat(), now.isoformat()),
    )
    return token


def get_user_by_session(conn, token: str | None):
    if not token:
        return None
    row = conn.execute(
        """
        SELECT u.id, u.name, u.email, u.phone, s.expires_at
        FROM sessions s
        JOIN users u ON u.id = s.user_id
        WHERE s.token = ?
        """,
        (token,),
    ).fetchone()
    if not row:
        return None
    if row["expires_at"] < datetime.utcnow().isoformat():
        conn.execute("DELETE FROM sessions WHERE token = ?", (token,))
        return None
    return {"id": row["id"], "name": row["name"], "email": row["email"], "phone": row["phone"]}


def merge_guest_owner_data(conn, guest_key: str | None, user_id: int):
    if not guest_key:
        return
    user_key = f"user:{user_id}"
    # Merge cart items
    guest_cart = conn.execute("SELECT * FROM cart_items WHERE owner_key = ?", (guest_key,)).fetchall()
    now_iso = datetime.utcnow().isoformat()
    for item in guest_cart:
        existing = conn.execute(
            "SELECT id, qty FROM cart_items WHERE owner_key = ? AND product_id = ? AND size = ? AND color = ?",
            (user_key, item["product_id"], item["size"], item["color"]),
        ).fetchone()
        if existing:
            conn.execute(
                "UPDATE cart_items SET qty = ?, updated_at = ? WHERE id = ?",
                (min(10, existing["qty"] + item["qty"]), now_iso, existing["id"]),
            )
            conn.execute("DELETE FROM cart_items WHERE id = ?", (item["id"],))
        else:
            conn.execute("UPDATE cart_items SET owner_key = ? WHERE id = ?", (user_key, item["id"]))

    # Merge wishlist items
    guest_wish = conn.execute("SELECT product_id FROM wishlist_items WHERE owner_key = ?", (guest_key,)).fetchall()
    for w in guest_wish:
        conn.execute(
            "INSERT OR IGNORE INTO wishlist_items (owner_key, product_id, created_at) VALUES (?, ?, ?)",
            (user_key, w["product_id"], now_iso),
        )
    conn.execute("DELETE FROM wishlist_items WHERE owner_key = ?", (guest_key,))
