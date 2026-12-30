"""
LUXE. Fashion E-Commerce Server & SQLite REST API
Run: python server.py [--port 8000]
"""
import argparse
import json
import os
import random
import secrets
from datetime import datetime
from http import cookies
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

from db.database import (
    BASE_DIR,
    create_session,
    get_conn,
    get_user_by_session,
    hash_password,
    init_db,
    merge_guest_owner_data,
    row_to_product,
    verify_password,
)


def parse_cookies(header_val: str | None) -> dict[str, str]:
    result = {}
    if not header_val:
        return result
    c = cookies.SimpleCookie()
    c.load(header_val)
    for k, morsel in c.items():
        result[k] = morsel.value
    return result


class LuxeHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def log_message(self, format, *args):
        pass

    def end_headers(self):
        # Prevent stale browser caching during development
        path = urlparse(self.path).path
        if path == "/" or path.endswith((".html", ".css", ".js")) or path.startswith("/api/"):
            self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
            self.send_header("Pragma", "no-cache")
            self.send_header("Expires", "0")
        super().end_headers()

    def send_head(self):
        # Disable 304 Not Modified responses for HTML/CSS/JS so updates always reflect immediately
        path = urlparse(self.path).path
        if path == "/" or path.endswith((".html", ".css", ".js")):
            if "If-Modified-Since" in self.headers:
                del self.headers["If-Modified-Since"]
            if "If-None-Match" in self.headers:
                del self.headers["If-None-Match"]
        return super().send_head()

    def _read_json(self):
        length = int(self.headers.get("Content-Length", 0) or 0)
        if length <= 0:
            return {}
        raw = self.rfile.read(length).decode("utf-8")
        return json.loads(raw) if raw else {}

    def _send_json(self, status: int, data: dict, extra_cookies: list[str] | None = None):
        payload = json.dumps(data).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(payload)))
        if extra_cookies:
            for c_str in extra_cookies:
                self.send_header("Set-Cookie", c_str)
        self.end_headers()
        self.wfile.write(payload)

    def _get_context(self, conn):
        jar = parse_cookies(self.headers.get("Cookie"))
        session_token = jar.get("luxe_session") or self.headers.get("X-Session-Token")
        guest_id = jar.get("luxe_guest")
        new_cookies = []
        if not guest_id:
            guest_id = secrets.token_hex(12)
            new_cookies.append(f"luxe_guest={guest_id}; Path=/; Max-Age=2592000; SameSite=Lax")
        user = get_user_by_session(conn, session_token)
        owner_key = f"user:{user['id']}" if user else f"guest:{guest_id}"
        return {
            "user": user,
            "session_token": session_token,
            "guest_key": f"guest:{guest_id}",
            "owner_key": owner_key,
            "new_cookies": new_cookies,
        }

    def _get_cart_payload(self, conn, owner_key: str):
        rows = conn.execute(
            """
            SELECT c.id AS cart_item_id, c.product_id, c.size, c.color, c.qty,
                   p.name, p.price, p.old_price, p.image, p.stock, p.category
            FROM cart_items c
            JOIN products p ON p.id = c.product_id
            WHERE c.owner_key = ?
            ORDER BY c.id ASC
            """,
            (owner_key,),
        ).fetchall()
        items = [
            {
                "cartItemId": r["cart_item_id"],
                "id": r["product_id"],
                "name": r["name"],
                "category": r["category"],
                "image": r["image"],
                "size": r["size"],
                "color": r["color"],
                "price": r["price"],
                "oldPrice": r["old_price"],
                "stock": r["stock"],
                "qty": r["qty"],
            }
            for r in rows
        ]
        count = sum(it["qty"] for it in items)
        subtotal = sum(it["price"] * it.get("qty", 1) for it in items)
        return {"items": items, "count": count, "subtotal": subtotal}

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path

        # Block direct access to Python source and raw SQLite DB
        if path.startswith("/db/") or path.endswith((".py", ".db", ".sqlite")):
            self.send_error(403, "Forbidden")
            return

        if not path.startswith("/api/"):
            if path == "/":
                self.path = "/index.html"
            return super().do_GET()

        qs = parse_qs(parsed.query)
        with get_conn() as conn:
            ctx = self._get_context(conn)

            if path == "/api/health":
                p_count = conn.execute("SELECT COUNT(*) FROM products").fetchone()[0]
                u_count = conn.execute("SELECT COUNT(*) FROM users").fetchone()[0]
                o_count = conn.execute("SELECT COUNT(*) FROM orders").fetchone()[0]
                return self._send_json(200, {"ok": True, "products": p_count, "users": u_count, "orders": o_count}, ctx["new_cookies"])

            if path == "/api/auth/me":
                cart = self._get_cart_payload(conn, ctx["owner_key"])
                wish_rows = conn.execute(
                    "SELECT product_id FROM wishlist_items WHERE owner_key = ?", (ctx["owner_key"],)
                ).fetchall()
                return self._send_json(
                    200,
                    {
                        "loggedIn": bool(ctx["user"]),
                        "user": ctx["user"],
                        "cartCount": cart["count"],
                        "wishlistIds": [r["product_id"] for r in wish_rows],
                    },
                    ctx["new_cookies"],
                )

            if path == "/api/products":
                rows = conn.execute("SELECT * FROM products").fetchall()
                all_products = [row_to_product(r) for r in rows]

                cat_counts = {}
                for p in all_products:
                    cat_counts[p["category"]] = cat_counts.get(p["category"], 0) + 1

                cats = [c for c in (qs.get("category", [""])[0]).split(",") if c]
                max_price = int(qs.get("maxPrice", ["10000"])[0] or 10000)
                sizes = [s for s in (qs.get("size", [""])[0]).split(",") if s]
                color = qs.get("color", [""])[0].strip()
                query = qs.get("q", [""])[0].strip().lower()
                collection = qs.get("collection", [""])[0].strip().lower()
                sort = qs.get("sort", ["popular"])[0]
                page = max(1, int(qs.get("page", ["1"])[0] or 1))
                per_page = max(1, int(qs.get("perPage", ["6"])[0] or 6))

                filtered = []
                for p in all_products:
                    if cats and p["category"] not in cats:
                        continue
                    if p["price"] > max_price:
                        continue
                    if sizes and not any(s in p["sizes"] for s in sizes):
                        continue
                    if color and not any(c["name"].lower() == color.lower() for c in p["colors"]):
                        continue
                    if collection == "winter" and not p["isWinter"]:
                        continue
                    if collection == "new" and not p["isNew"]:
                        continue
                    if query:
                        hay = f"{p['name']} {p['category']} {p['description']}".lower()
                        if query not in hay:
                            continue
                    filtered.append(p)

                if sort == "newest":
                    filtered.sort(key=lambda x: x["createdAt"], reverse=True)
                elif sort == "price-asc":
                    filtered.sort(key=lambda x: x["price"])
                elif sort == "price-desc":
                    filtered.sort(key=lambda x: x["price"], reverse=True)
                else:
                    filtered.sort(key=lambda x: x["popularity"], reverse=True)

                total = len(filtered)
                total_pages = max(1, (total + per_page - 1) // per_page)
                page = min(page, total_pages)
                start = (page - 1) * per_page
                return self._send_json(
                    200,
                    {
                        "items": filtered[start : start + per_page],
                        "total": total,
                        "page": page,
                        "totalPages": total_pages,
                        "categoryCounts": cat_counts,
                    },
                    ctx["new_cookies"],
                )

            if path.startswith("/api/products/"):
                pid = path.split("/api/products/", 1)[1].strip("/")
                row = conn.execute("SELECT * FROM products WHERE id = ?", (pid,)).fetchone()
                if not row:
                    return self._send_json(404, {"error": "Product not found"}, ctx["new_cookies"])
                product = row_to_product(row)
                reviews = [
                    dict(r)
                    for r in conn.execute(
                        "SELECT id, user_name, rating, comment, created_at FROM product_reviews WHERE product_id = ? ORDER BY id DESC",
                        (pid,),
                    ).fetchall()
                ]
                rel_rows = conn.execute(
                    "SELECT * FROM products WHERE id != ? ORDER BY popularity DESC LIMIT 4", (pid,)
                ).fetchall()
                return self._send_json(
                    200,
                    {
                        "product": product,
                        "reviews": reviews,
                        "related": [row_to_product(r) for r in rel_rows],
                    },
                    ctx["new_cookies"],
                )

            if path == "/api/cart":
                return self._send_json(200, self._get_cart_payload(conn, ctx["owner_key"]), ctx["new_cookies"])

            if path == "/api/wishlist":
                rows = conn.execute(
                    """
                    SELECT p.* FROM wishlist_items w
                    JOIN products p ON p.id = w.product_id
                    WHERE w.owner_key = ?
                    ORDER BY w.id DESC
                    """,
                    (ctx["owner_key"],),
                ).fetchall()
                return self._send_json(
                    200, {"items": [row_to_product(r) for r in rows]}, ctx["new_cookies"]
                )

            if path == "/api/addresses":
                if not ctx["user"]:
                    return self._send_json(401, {"error": "Authentication required"}, ctx["new_cookies"])
                rows = conn.execute(
                    "SELECT id, name, street, city, zip, phone, is_default FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC",
                    (ctx["user"]["id"],),
                ).fetchall()
                return self._send_json(
                    200,
                    {
                        "items": [
                            {
                                "id": r["id"],
                                "name": r["name"],
                                "street": r["street"],
                                "city": r["city"],
                                "zip": r["zip"],
                                "phone": r["phone"],
                                "isDefault": bool(r["is_default"]),
                            }
                            for r in rows
                        ]
                    },
                    ctx["new_cookies"],
                )

            if path == "/api/orders":
                if not ctx["user"]:
                    return self._send_json(401, {"error": "Authentication required"}, ctx["new_cookies"])
                order_rows = conn.execute(
                    "SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC", (ctx["user"]["id"],)
                ).fetchall()
                orders = []
                for o in order_rows:
                    item_rows = conn.execute(
                        "SELECT product_id, product_name, image, size, color, unit_price, qty FROM order_items WHERE order_id = ?",
                        (o["id"],),
                    ).fetchall()
                    orders.append(
                        {
                            "id": o["order_code"],
                            "date": o["date_label"],
                            "status": o["status"],
                            "paymentMethod": o["payment_method"],
                            "deliveryMethod": o["delivery_method"],
                            "address": json.loads(o["shipping_address_json"]),
                            "promoCode": o["promo_code"],
                            "subtotal": o["subtotal"],
                            "discount": o["discount"],
                            "shipping": o["shipping_fee"],
                            "total": o["total"],
                            "items": [
                                {
                                    "id": it["product_id"],
                                    "name": it["product_name"],
                                    "image": it["image"],
                                    "size": it["size"],
                                    "color": it["color"],
                                    "price": it["unit_price"],
                                    "qty": it["qty"],
                                }
                                for it in item_rows
                            ],
                        }
                    )
                return self._send_json(200, {"items": orders}, ctx["new_cookies"])

            if path.startswith("/api/orders/"):
                if not ctx["user"]:
                    return self._send_json(401, {"error": "Authentication required"}, ctx["new_cookies"])
                code = path.split("/api/orders/", 1)[1].strip("/")
                o = conn.execute(
                    "SELECT * FROM orders WHERE order_code = ? AND user_id = ?", (code, ctx["user"]["id"])
                ).fetchone()
                if not o:
                    return self._send_json(404, {"error": "Order not found"}, ctx["new_cookies"])
                item_rows = conn.execute(
                    "SELECT product_id, product_name, image, size, color, unit_price, qty FROM order_items WHERE order_id = ?",
                    (o["id"],),
                ).fetchall()
                return self._send_json(
                    200,
                    {
                        "order": {
                            "id": o["order_code"],
                            "date": o["date_label"],
                            "status": o["status"],
                            "paymentMethod": o["payment_method"],
                            "deliveryMethod": o["delivery_method"],
                            "address": json.loads(o["shipping_address_json"]),
                            "promoCode": o["promo_code"],
                            "subtotal": o["subtotal"],
                            "discount": o["discount"],
                            "shipping": o["shipping_fee"],
                            "total": o["total"],
                            "items": [
                                {
                                    "id": it["product_id"],
                                    "name": it["product_name"],
                                    "image": it["image"],
                                    "size": it["size"],
                                    "color": it["color"],
                                    "price": it["unit_price"],
                                    "qty": it["qty"],
                                }
                                for it in item_rows
                            ],
                        }
                    },
                    ctx["new_cookies"],
                )

            return self._send_json(404, {"error": "Not found"}, ctx["new_cookies"])

    def do_POST(self):
        path = urlparse(self.path).path
        body = self._read_json()

        with get_conn() as conn:
            ctx = self._get_context(conn)

            if path == "/api/auth/login":
                mode = body.get("mode", "password")
                email = (body.get("email") or "").strip().lower()
                password = body.get("password") or ""

                if mode == "demo":
                    user_row = conn.execute("SELECT * FROM users WHERE email = ?", ("john.doe@luxe.com",)).fetchone()
                elif mode == "social":
                    social_email = email or "john.doe@luxe.com"
                    user_row = conn.execute("SELECT * FROM users WHERE email = ?", (social_email,)).fetchone()
                    if not user_row:
                        now_iso = datetime.utcnow().isoformat()
                        cur = conn.execute(
                            "INSERT INTO users (name, email, phone, password_hash, created_at) VALUES (?, ?, ?, ?, ?)",
                            (body.get("name") or "John Doe", social_email, "+91 98765 43210", hash_password(secrets.token_hex(16)), now_iso),
                        )
                        user_row = conn.execute("SELECT * FROM users WHERE id = ?", (cur.lastrowid,)).fetchone()
                else:
                    if not email or not password:
                        return self._send_json(400, {"error": "Email and password are required."}, ctx["new_cookies"])
                    user_row = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
                    if not user_row or not verify_password(password, user_row["password_hash"]):
                        return self._send_json(401, {"error": "Invalid email or password."}, ctx["new_cookies"])

                merge_guest_owner_data(conn, ctx["guest_key"], user_row["id"])
                token = create_session(conn, user_row["id"])
                conn.commit()
                cookies_out = ctx["new_cookies"] + [
                    f"luxe_session={token}; Path=/; HttpOnly; Max-Age=1209600; SameSite=Lax"
                ]
                return self._send_json(
                    200,
                    {
                        "loggedIn": True,
                        "user": {
                            "id": user_row["id"],
                            "name": user_row["name"],
                            "email": user_row["email"],
                            "phone": user_row["phone"],
                        },
                    },
                    cookies_out,
                )

            if path == "/api/auth/signup":
                name = (body.get("name") or "").strip()
                email = (body.get("email") or "").strip().lower()
                password = body.get("password") or ""
                phone = (body.get("phone") or "+91 98765 00000").strip()
                if not name or not email or len(password) < 6:
                    return self._send_json(400, {"error": "Please provide name, valid email, and password (6+ chars)."}, ctx["new_cookies"])
                if conn.execute("SELECT id FROM users WHERE email = ?", (email,)).fetchone():
                    return self._send_json(409, {"error": "An account with this email already exists."}, ctx["new_cookies"])

                now_iso = datetime.utcnow().isoformat()
                cur = conn.execute(
                    "INSERT INTO users (name, email, phone, password_hash, created_at) VALUES (?, ?, ?, ?, ?)",
                    (name, email, phone, hash_password(password), now_iso),
                )
                uid = cur.lastrowid
                merge_guest_owner_data(conn, ctx["guest_key"], uid)
                token = create_session(conn, uid)
                conn.commit()
                cookies_out = ctx["new_cookies"] + [
                    f"luxe_session={token}; Path=/; HttpOnly; Max-Age=1209600; SameSite=Lax"
                ]
                return self._send_json(
                    201,
                    {"loggedIn": True, "user": {"id": uid, "name": name, "email": email, "phone": phone}},
                    cookies_out,
                )

            if path == "/api/auth/logout":
                if ctx["session_token"]:
                    conn.execute("DELETE FROM sessions WHERE token = ?", (ctx["session_token"],))
                    conn.commit()
                cookies_out = ctx["new_cookies"] + ["luxe_session=; Path=/; HttpOnly; Max-Age=0; SameSite=Lax"]
                return self._send_json(200, {"loggedIn": False}, cookies_out)

            if path.startswith("/api/products/") and path.endswith("/reviews"):
                pid = path[len("/api/products/") : -len("/reviews")].strip("/")
                prod = conn.execute("SELECT id FROM products WHERE id = ?", (pid,)).fetchone()
                if not prod:
                    return self._send_json(404, {"error": "Product not found"}, ctx["new_cookies"])
                author = (body.get("author") or (ctx["user"]["name"] if ctx["user"] else "Verified Shopper")).strip()
                rating = max(1, min(5, int(body.get("rating") or 5)))
                comment = (body.get("comment") or "").strip()
                if not comment:
                    return self._send_json(400, {"error": "Review comment is required."}, ctx["new_cookies"])
                dt = datetime.utcnow().strftime("%d %b %Y")
                conn.execute(
                    "INSERT INTO product_reviews (product_id, user_name, rating, comment, created_at) VALUES (?, ?, ?, ?, ?)",
                    (pid, author, rating, comment, dt),
                )
                agg = conn.execute(
                    "SELECT AVG(rating) AS avg_r, COUNT(*) AS cnt FROM product_reviews WHERE product_id = ?", (pid,)
                ).fetchone()
                conn.execute(
                    "UPDATE products SET rating = ?, reviews_count = ? WHERE id = ?",
                    (round(float(agg["avg_r"]), 1), int(agg["cnt"]), pid),
                )
                conn.commit()
                return self._send_json(201, {"ok": True, "rating": round(float(agg["avg_r"]), 1), "reviews": int(agg["cnt"])}, ctx["new_cookies"])

            if path == "/api/cart":
                pid = body.get("productId")
                size = body.get("size") or "M"
                color = body.get("color") or "Default"
                qty = max(1, min(10, int(body.get("qty") or 1)))
                prod = conn.execute("SELECT id, name, stock FROM products WHERE id = ?", (pid,)).fetchone()
                if not prod:
                    return self._send_json(404, {"error": "Product not found"}, ctx["new_cookies"])
                now_iso = datetime.utcnow().isoformat()
                existing = conn.execute(
                    "SELECT id, qty FROM cart_items WHERE owner_key = ? AND product_id = ? AND size = ? AND color = ?",
                    (ctx["owner_key"], pid, size, color),
                ).fetchone()
                if existing:
                    new_qty = min(prod["stock"], min(10, existing["qty"] + qty))
                    conn.execute("UPDATE cart_items SET qty = ?, updated_at = ? WHERE id = ?", (new_qty, now_iso, existing["id"]))
                else:
                    conn.execute(
                        "INSERT INTO cart_items (owner_key, product_id, size, color, qty, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
                        (ctx["owner_key"], pid, size, color, min(prod["stock"], qty), now_iso),
                    )
                conn.commit()
                return self._send_json(200, self._get_cart_payload(conn, ctx["owner_key"]), ctx["new_cookies"])

            if path == "/api/promo/validate":
                code = (body.get("code") or "").strip().upper()
                subtotal = int(body.get("subtotal") or 0)
                promo = conn.execute("SELECT * FROM promo_codes WHERE code = ? AND active = 1", (code,)).fetchone()
                if not promo:
                    return self._send_json(404, {"error": "Invalid promo code. Try LUXE10 or WELCOME15."}, ctx["new_cookies"])
                if subtotal < promo["min_order"]:
                    return self._send_json(
                        400,
                        {"error": f"{code} requires a minimum order of ₹{promo['min_order']:,}."},
                        ctx["new_cookies"],
                    )
                discount = round(subtotal * promo["discount_percent"] / 100)
                return self._send_json(
                    200,
                    {"code": promo["code"], "discountPercent": promo["discount_percent"], "discount": discount},
                    ctx["new_cookies"],
                )

            if path == "/api/wishlist/toggle":
                pid = body.get("productId")
                if not conn.execute("SELECT id FROM products WHERE id = ?", (pid,)).fetchone():
                    return self._send_json(404, {"error": "Product not found"}, ctx["new_cookies"])
                existing = conn.execute(
                    "SELECT id FROM wishlist_items WHERE owner_key = ? AND product_id = ?", (ctx["owner_key"], pid)
                ).fetchone()
                if existing:
                    conn.execute("DELETE FROM wishlist_items WHERE id = ?", (existing["id"],))
                    added = False
                else:
                    conn.execute(
                        "INSERT INTO wishlist_items (owner_key, product_id, created_at) VALUES (?, ?, ?)",
                        (ctx["owner_key"], pid, datetime.utcnow().isoformat()),
                    )
                    added = True
                conn.commit()
                return self._send_json(200, {"added": added, "productId": pid}, ctx["new_cookies"])

            if path == "/api/addresses":
                if not ctx["user"]:
                    return self._send_json(401, {"error": "Authentication required"}, ctx["new_cookies"])
                name = (body.get("name") or "").strip()
                street = (body.get("street") or "").strip()
                city = (body.get("city") or "").strip()
                zip_code = (body.get("zip") or "").strip()
                phone = (body.get("phone") or "").strip()
                if not name or not street or not city or not zip_code:
                    return self._send_json(400, {"error": "All address fields are required."}, ctx["new_cookies"])
                count = conn.execute("SELECT COUNT(*) FROM addresses WHERE user_id = ?", (ctx["user"]["id"],)).fetchone()[0]
                is_default = 1 if count == 0 or body.get("isDefault") else 0
                if is_default:
                    conn.execute("UPDATE addresses SET is_default = 0 WHERE user_id = ?", (ctx["user"]["id"],))
                cur = conn.execute(
                    "INSERT INTO addresses (user_id, name, street, city, zip, phone, is_default, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                    (ctx["user"]["id"], name, street, city, zip_code, phone, is_default, datetime.utcnow().isoformat()),
                )
                conn.commit()
                return self._send_json(201, {"id": cur.lastrowid}, ctx["new_cookies"])

            if path.startswith("/api/addresses/") and path.endswith("/default"):
                if not ctx["user"]:
                    return self._send_json(401, {"error": "Authentication required"}, ctx["new_cookies"])
                aid = int(path[len("/api/addresses/") : -len("/default")].strip("/"))
                conn.execute("UPDATE addresses SET is_default = 0 WHERE user_id = ?", (ctx["user"]["id"],))
                conn.execute("UPDATE addresses SET is_default = 1 WHERE id = ? AND user_id = ?", (aid, ctx["user"]["id"]))
                conn.commit()
                return self._send_json(200, {"ok": True}, ctx["new_cookies"])

            if path == "/api/orders":
                if not ctx["user"]:
                    return self._send_json(401, {"error": "Please sign in to place an order."}, ctx["new_cookies"])
                cart = self._get_cart_payload(conn, ctx["owner_key"])
                if not cart["items"]:
                    return self._send_json(400, {"error": "Your cart is empty."}, ctx["new_cookies"])

                address = body.get("address")
                if not address or not address.get("street"):
                    return self._send_json(400, {"error": "Please select a shipping address."}, ctx["new_cookies"])

                delivery_type = body.get("deliveryType", "standard")
                delivery_method = "Express Delivery (1–2 days)" if delivery_type == "express" else "Standard Delivery (3–5 days)"
                payment_method = (body.get("paymentMethod") or "Credit Card").strip()
                promo_code = (body.get("promoCode") or "").strip().upper()

                subtotal = cart["subtotal"]
                discount = 0
                if promo_code:
                    promo = conn.execute("SELECT * FROM promo_codes WHERE code = ? AND active = 1", (promo_code,)).fetchone()
                    if promo and subtotal >= promo["min_order"]:
                        discount = round(subtotal * promo["discount_percent"] / 100)
                    else:
                        promo_code = ""

                # Free express shipping on orders >= 4999
                if delivery_type == "express":
                    shipping_fee = 0 if subtotal >= 4999 else 199
                else:
                    shipping_fee = 0

                total = max(0, subtotal - discount + shipping_fee)
                order_code = f"LUXE{random.randint(100000, 999999)}"
                date_label = datetime.utcnow().strftime("%d %b %Y")
                now_iso = datetime.utcnow().isoformat()

                cur = conn.execute(
                    """
                    INSERT INTO orders (
                        order_code, user_id, date_label, status, payment_method, delivery_method,
                        shipping_address_json, promo_code, subtotal, discount, shipping_fee, total, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        order_code,
                        ctx["user"]["id"],
                        date_label,
                        "Confirmed",
                        payment_method,
                        delivery_method,
                        json.dumps(address),
                        promo_code,
                        subtotal,
                        discount,
                        shipping_fee,
                        total,
                        now_iso,
                    ),
                )
                oid = cur.lastrowid
                for it in cart["items"]:
                    conn.execute(
                        """
                        INSERT INTO order_items (order_id, product_id, product_name, image, size, color, unit_price, qty)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        (oid, it["id"], it["name"], it["image"], it["size"], it["color"], it["price"], it["qty"]),
                    )
                    conn.execute(
                        "UPDATE products SET stock = MAX(0, stock - ?) WHERE id = ?", (it["qty"], it["id"])
                    )
                conn.execute("DELETE FROM cart_items WHERE owner_key = ?", (ctx["owner_key"],))
                conn.commit()
                return self._send_json(201, {"orderCode": order_code, "total": total}, ctx["new_cookies"])

            if path.startswith("/api/orders/") and path.endswith("/cancel"):
                if not ctx["user"]:
                    return self._send_json(401, {"error": "Authentication required"}, ctx["new_cookies"])
                code = path[len("/api/orders/") : -len("/cancel")].strip("/")
                row = conn.execute(
                    "SELECT id, status FROM orders WHERE order_code = ? AND user_id = ?", (code, ctx["user"]["id"])
                ).fetchone()
                if not row:
                    return self._send_json(404, {"error": "Order not found"}, ctx["new_cookies"])
                if row["status"] != "Confirmed":
                    return self._send_json(400, {"error": "Only confirmed orders can be cancelled."}, ctx["new_cookies"])
                conn.execute("UPDATE orders SET status = 'Cancelled' WHERE id = ?", (row["id"],))
                conn.commit()
                return self._send_json(200, {"ok": True, "status": "Cancelled"}, ctx["new_cookies"])

            if path == "/api/newsletter":
                email = (body.get("email") or "").strip().lower()
                if not email or "@" not in email:
                    return self._send_json(400, {"error": "Please enter a valid email address."}, ctx["new_cookies"])
                conn.execute(
                    "INSERT OR IGNORE INTO newsletter_subscribers (email, created_at) VALUES (?, ?)",
                    (email, datetime.utcnow().isoformat()),
                )
                conn.commit()
                return self._send_json(200, {"ok": True, "email": email}, ctx["new_cookies"])

            return self._send_json(404, {"error": "Not found"}, ctx["new_cookies"])

    def do_PUT(self):
        path = urlparse(self.path).path
        body = self._read_json()
        with get_conn() as conn:
            ctx = self._get_context(conn)
            if path == "/api/auth/profile":
                if not ctx["user"]:
                    return self._send_json(401, {"error": "Authentication required"}, ctx["new_cookies"])
                name = (body.get("name") or "").strip()
                email = (body.get("email") or "").strip().lower()
                phone = (body.get("phone") or "").strip()
                if not name or not email:
                    return self._send_json(400, {"error": "Name and email are required."}, ctx["new_cookies"])
                conn.execute(
                    "UPDATE users SET name = ?, email = ?, phone = ? WHERE id = ?",
                    (name, email, phone, ctx["user"]["id"]),
                )
                conn.commit()
                return self._send_json(
                    200, {"user": {"id": ctx["user"]["id"], "name": name, "email": email, "phone": phone}}, ctx["new_cookies"]
                )

            if path.startswith("/api/addresses/"):
                if not ctx["user"]:
                    return self._send_json(401, {"error": "Authentication required"}, ctx["new_cookies"])
                aid = int(path.split("/api/addresses/", 1)[1].strip("/"))
                conn.execute(
                    "UPDATE addresses SET name = ?, street = ?, city = ?, zip = ?, phone = ? WHERE id = ? AND user_id = ?",
                    (
                        (body.get("name") or "").strip(),
                        (body.get("street") or "").strip(),
                        (body.get("city") or "").strip(),
                        (body.get("zip") or "").strip(),
                        (body.get("phone") or "").strip(),
                        aid,
                        ctx["user"]["id"],
                    ),
                )
                conn.commit()
                return self._send_json(200, {"ok": True}, ctx["new_cookies"])

            return self._send_json(404, {"error": "Not found"}, ctx["new_cookies"])

    def do_PATCH(self):
        path = urlparse(self.path).path
        body = self._read_json()
        with get_conn() as conn:
            ctx = self._get_context(conn)
            if path.startswith("/api/cart/"):
                item_id = int(path.split("/api/cart/", 1)[1].strip("/"))
                qty = int(body.get("qty") or 0)
                if qty <= 0:
                    conn.execute("DELETE FROM cart_items WHERE id = ? AND owner_key = ?", (item_id, ctx["owner_key"]))
                else:
                    conn.execute(
                        "UPDATE cart_items SET qty = ?, updated_at = ? WHERE id = ? AND owner_key = ?",
                        (min(10, qty), datetime.utcnow().isoformat(), item_id, ctx["owner_key"]),
                    )
                conn.commit()
                return self._send_json(200, self._get_cart_payload(conn, ctx["owner_key"]), ctx["new_cookies"])
            return self._send_json(404, {"error": "Not found"}, ctx["new_cookies"])

    def do_DELETE(self):
        path = urlparse(self.path).path
        with get_conn() as conn:
            ctx = self._get_context(conn)
            if path.startswith("/api/cart/"):
                item_id = int(path.split("/api/cart/", 1)[1].strip("/"))
                conn.execute("DELETE FROM cart_items WHERE id = ? AND owner_key = ?", (item_id, ctx["owner_key"]))
                conn.commit()
                return self._send_json(200, self._get_cart_payload(conn, ctx["owner_key"]), ctx["new_cookies"])

            if path.startswith("/api/addresses/"):
                if not ctx["user"]:
                    return self._send_json(401, {"error": "Authentication required"}, ctx["new_cookies"])
                aid = int(path.split("/api/addresses/", 1)[1].strip("/"))
                conn.execute("DELETE FROM addresses WHERE id = ? AND user_id = ?", (aid, ctx["user"]["id"]))
                conn.commit()
                return self._send_json(200, {"ok": True}, ctx["new_cookies"])

            return self._send_json(404, {"error": "Not found"}, ctx["new_cookies"])


def main():
    parser = argparse.ArgumentParser(description="Run LUXE. Fashion Storefront Server")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8000)
    args = parser.parse_args()

    init_db()
    server = ThreadingHTTPServer((args.host, args.port), LuxeHandler)
    print(f"LUXE. server running at http://{args.host}:{args.port} (SQLite DB: db/luxe.db)")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
