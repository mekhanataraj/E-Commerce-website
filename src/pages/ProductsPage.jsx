import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import ProductCard from "../components/ProductCard";
import { luxeApi } from "../services/api";
import { formatINR } from "../utils/format";

const CATEGORIES = ["Men", "Women", "Accessories"];
const SIZES = ["S", "M", "L", "XL", "One Size"];
const COLORS = [
  { name: "Black", hex: "#111111" },
  { name: "Beige", hex: "#d5b393" },
  { name: "Slate", hex: "#7d8494" },
  { name: "Coral", hex: "#e8706a" }
];

export default function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [selectedCategories, setSelectedCategories] = useState(() =>
    searchParams.get("category") ? searchParams.get("category").split(",").filter(Boolean) : []
  );
  const [maxPrice, setMaxPrice] = useState(10000);
  const [selectedSizes, setSelectedSizes] = useState([]);
  const [selectedColor, setSelectedColor] = useState("");
  const [query, setQuery] = useState(() => searchParams.get("q") || "");
  const [collection, setCollection] = useState(() => searchParams.get("collection") || "");
  const [sort, setSort] = useState(() => searchParams.get("sort") || "popular");
  const [page, setPage] = useState(1);

  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [categoryCounts, setCategoryCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryTick, setRetryTick] = useState(0);

  useEffect(() => {
    document.title = "Products | LUXE.";
  }, []);

  useEffect(() => {
    const qParam = searchParams.get("q") || "";
    const catParam = searchParams.get("category") || "";
    const colParam = searchParams.get("collection") || "";
    const sortParam = searchParams.get("sort") || "popular";
    setQuery(qParam);
    setCollection(colParam);
    setSort(sortParam);
    setSelectedCategories(catParam ? catParam.split(",").filter(Boolean) : []);
    setPage(1);
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    const qs = new URLSearchParams();
    if (selectedCategories.length) qs.set("category", selectedCategories.join(","));
    qs.set("maxPrice", String(maxPrice));
    if (selectedSizes.length) qs.set("size", selectedSizes.join(","));
    if (selectedColor) qs.set("color", selectedColor);
    if (query) qs.set("q", query);
    if (collection) qs.set("collection", collection);
    qs.set("sort", sort);
    qs.set("page", String(page));
    qs.set("perPage", "6");

    luxeApi
      .getProducts(qs.toString())
      .then((data) => {
        if (!active) return;
        setProducts(data.items || []);
        setTotal(Number(data.total || 0));
        setTotalPages(Number(data.totalPages || 1));
        if (data.categoryCounts) setCategoryCounts(data.categoryCounts);
      })
      .catch(() => {
        if (active) setError("Unable to load products right now.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedCategories, maxPrice, selectedSizes, selectedColor, query, collection, sort, page, retryTick]);

  function toggleCategory(cat) {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
    setPage(1);
  }

  function toggleSize(sz) {
    setSelectedSizes((prev) =>
      prev.includes(sz) ? prev.filter((s) => s !== sz) : [...prev, sz]
    );
    setPage(1);
  }

  function resetAll() {
    setSelectedCategories([]);
    setMaxPrice(10000);
    setSelectedSizes([]);
    setSelectedColor("");
    setQuery("");
    setCollection("");
    setSort("popular");
    setPage(1);
    setSearchParams({});
  }

  return (
    <>
      <div className="breadcrumb">
        <Link to="/">Home</Link> <span>&rsaquo;</span> <span>Products</span>
      </div>

      <div className="page-header">
        <div>
          <h1>Our Collection</h1>
          <p className="muted">Discover fashion that fits your style.</p>
        </div>
      </div>

      <div className="split side">
        <aside className="filter-panel" aria-label="Product filters">
          <div className="filter-head">
            <h3 style={{ margin: 0 }}>Filter By</h3>
            <button type="button" className="btn sm line" id="reset-filters" onClick={resetAll}>
              Reset
            </button>
          </div>

          <div className="filter-group">
            <b>Category</b>
            <div id="filter-categories">
              {CATEGORIES.map((name) => (
                <label className="check-row" key={name}>
                  <span>
                    <input
                      type="checkbox"
                      value={name}
                      checked={selectedCategories.includes(name)}
                      onChange={() => toggleCategory(name)}
                    />{" "}
                    {name}
                  </span>
                  <span className="muted">({categoryCounts[name] ?? 0})</span>
                </label>
              ))}
            </div>
          </div>

          <div className="filter-group">
            <b>Price Range</b>
            <input
              type="range"
              id="filter-price"
              min="1000"
              max="10000"
              step="250"
              value={maxPrice}
              onChange={(e) => {
                setMaxPrice(Number(e.target.value));
                setPage(1);
              }}
            />
            <div className="row" style={{ margin: "6px 0 0", fontSize: "13px", color: "var(--grey)" }}>
              <span>&#8377;0</span>
              <span id="filter-price-val">Up to {formatINR(maxPrice)}</span>
            </div>
          </div>

          <div className="filter-group">
            <b>Size</b>
            <div className="size-chips" id="filter-sizes">
              {SIZES.map((s) => (
                <label className="size-chip" key={s}>
                  <input
                    type="checkbox"
                    value={s}
                    checked={selectedSizes.includes(s)}
                    onChange={() => toggleSize(s)}
                  />
                  <span>{s}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="filter-group">
            <b>Color</b>
            <div className="color-dots" id="filter-colors">
              {COLORS.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  className={`color-dot ${selectedColor === c.name ? "active" : ""}`}
                  style={{ background: c.hex }}
                  title={c.name}
                  aria-label={`Filter by ${c.name}`}
                  onClick={() => {
                    setSelectedColor((prev) => (prev === c.name ? "" : c.name));
                    setPage(1);
                  }}
                />
              ))}
            </div>
          </div>
        </aside>

        <section>
          <div className="toolbar">
            <div className="toolbar-left" id="active-chips">
              {query && (
                <span className="chip-tag">
                  Search: &quot;{query}&quot;{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      setPage(1);
                    }}
                  >
                    &times;
                  </button>
                </span>
              )}
              {collection === "winter" && (
                <span className="chip-tag">
                  Winter Collection{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setCollection("");
                      setPage(1);
                    }}
                  >
                    &times;
                  </button>
                </span>
              )}
              {selectedColor && (
                <span className="chip-tag">
                  Color: {selectedColor}{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedColor("");
                      setPage(1);
                    }}
                  >
                    &times;
                  </button>
                </span>
              )}
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "12px", marginLeft: "auto" }}>
              <label style={{ fontSize: "13.5px", display: "flex", alignItems: "center", gap: "8px" }}>
                <span className="muted">Sort by:</span>
                <select
                  id="sort-select"
                  value={sort}
                  onChange={(e) => {
                    setSort(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="popular">Popular</option>
                  <option value="newest">Newest</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                </select>
              </label>
              <span className="muted" id="product-count" style={{ fontSize: "13.5px" }}>
                {loading ? "Loading..." : `${total} Product${total === 1 ? "" : "s"}`}
              </span>
            </div>
          </div>

          <div className="grid three" id="products-grid">
            {error ? (
              <div className="box empty-state" style={{ gridColumn: "1 / -1" }}>
                <h3>Unable to load collection</h3>
                <p>{error}</p>
                <button
                  type="button"
                  className="btn"
                  onClick={() => setRetryTick((t) => t + 1)}
                >
                  Retry
                </button>
              </div>
            ) : !loading && products.length === 0 ? (
              <div className="box empty-state" style={{ gridColumn: "1 / -1" }}>
                <h3>No matching products</h3>
                <p>Try adjusting your category, price range, or search filters.</p>
                <button type="button" className="btn" id="empty-reset" onClick={resetAll}>
                  Reset All Filters
                </button>
              </div>
            ) : (
              products.map((p) => <ProductCard key={p.id} product={p} />)
            )}
          </div>

          {totalPages > 1 && (
            <div className="pagination" id="pagination">
              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pNum) => (
                <button
                  key={pNum}
                  type="button"
                  className={`page-btn ${pNum === page ? "active" : ""}`}
                  onClick={() => {
                    setPage(pNum);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                >
                  {pNum}
                </button>
              ))}
              <button
                type="button"
                className="page-btn"
                disabled={page >= totalPages}
                onClick={() => {
                  setPage((prev) => Math.min(totalPages, prev + 1));
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              >
                &rarr;
              </button>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
