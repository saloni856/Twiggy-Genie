import { useCallback, useEffect, useMemo, useState } from "react";

const API = (import.meta as any).env?.VITE_API_URL || "http://localhost:3000";
type Restaurant = { id: string; name: string; city: string; cuisine: string; description: string; rating: number; is_open: boolean; price_band: number; eta_min?: number };
type Dish = { id: string; restaurant_id: string; name: string; price: number; veg_type: string; jain_friendly: boolean; spice_level: number; allergens: string[]; rating: number; prep_minutes?: number; restaurant?: string; blocked_reason?: string; quantity?: number; line_total?: number };
type Cart = { items: Dish[]; subtotal: number; delivery_fee: number; total: number };
type Page = "Home" | "Explore" | "Genie AI" | "Favorites" | "My Cart" | "My Orders" | "My Profile" | "Settings";
const navMain: { label: Page; icon: string }[] = [{ label: "Home", icon: "⌂" }, { label: "Genie AI", icon: "✦" }, { label: "Explore", icon: "⌕" }, { label: "Favorites", icon: "♡" }, { label: "My Cart", icon: "▱" }, { label: "My Orders", icon: "▤" }];
const navAccount: { label: Page; icon: string }[] = [{ label: "My Profile", icon: "◉" }, { label: "Settings", icon: "⚙" }];
const foodImages = [
  "https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1567620832903-9fc6debc209f?auto=format&fit=crop&w=900&q=85"
];
const restaurantImages = [
  "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1552566626-52f8b828add9?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=900&q=85"
];

export default function App() {
  const [page, setPage] = useState<Page>("Home");
  const [city, setCity] = useState("Bengaluru");
  const [diet, setDiet] = useState("veg");
  const [allergens, setAllergens] = useState("peanut");
  const [budget, setBudget] = useState("500");
  const [token, setToken] = useState("");
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [cart, setCart] = useState<Cart>({ items: [], subtotal: 0, delivery_fee: 0, total: 0 });
  const [chat, setChat] = useState<{ role: "genie" | "you"; text: string }[]>([{ role: "genie", text: "Hi! I'm Genie, your personal food companion. Tell me what you're craving, your budget, or any dietary preferences." }]);
  const [message, setMessage] = useState("");
  const [suggestions, setSuggestions] = useState<Dish[]>([]);
  const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);
  const [menu, setMenu] = useState<Dish[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [favorites, setFavorites] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem("twiggy-favorites") || "[]"); } catch { return []; } });
  const [orders, setOrders] = useState<{ id: string; status: string; total: number; created: string }[]>([]);
  const [preview, setPreview] = useState<any>(null);
  const [orderId, setOrderId] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [aiMode, setAiMode] = useState("Checking Gemini connection...");
  const [profileOpen, setProfileOpen] = useState(false);

  const headers = useCallback(() => ({ "Content-Type": "application/json", Authorization: `Bearer ${token}` }), [token]);
  const request = useCallback(async (path: string, body?: any) => {
    const response = await fetch(`${API}${path}`, { method: body ? "POST" : "GET", headers: headers(), ...(body ? { body: JSON.stringify(body) } : {}) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Something went wrong. Please try again.");
    return data;
  }, [headers]);

  const notify = (text: string) => { setNotice(text); window.setTimeout(() => setNotice(""), 3600); };
  const createSession = useCallback(async () => {
    try {
      const response = await fetch(`${API}/api/session`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ city, diet, allergens: allergens.split(",").map(x => x.trim()).filter(Boolean), budget: Number(budget) }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || "Could not create session");
      setToken(data.token); return data.token as string;
    } catch { notify("Can't connect to Twiggy API. Make sure the backend is running on port 3000."); return ""; }
  }, [city, diet, allergens, budget]);

  const loadRestaurants = useCallback(async () => {
    try { const response = await fetch(`${API}/api/restaurants?city=${encodeURIComponent(city)}`); const data = await response.json(); setRestaurants(data.restaurants || []); }
    catch { notify("Unable to load restaurants. Check your backend connection."); }
  }, [city]);
  const refreshCart = useCallback(async () => { if (!token) return; try { setCart(await request("/api/tools/view_cart", {})); } catch { /* session may be initializing */ } }, [request, token]);
  const loadMenu = async (restaurant: Restaurant) => {
    setSelectedRestaurant(restaurant); setLoading(true);
    try { const data = await request("/api/tools/get_menu", { restaurant_id: restaurant.id }); setMenu(data.menu || []); setPage("Explore"); }
    catch (error: any) { notify(error.message); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    fetch(`${API}/api/ai/status`).then(r => r.json()).then(data => setAiMode(data.configured ? `Gemini AI · ${data.model}` : "Basic matching · Gemini key not configured")).catch(() => setAiMode("AI status unavailable"));
  }, []);
  useEffect(() => { createSession(); }, []);
  useEffect(() => { loadRestaurants(); }, [loadRestaurants]);
  useEffect(() => { if (token) refreshCart(); }, [token, refreshCart]);
  useEffect(() => {
    if (page !== "My Orders" || !token) return;
    request("/api/tools/get_order_history", {}).then((data: any) => {
      setOrders((data.orders || []).map((o: any) => ({ id: o.order_id, status: o.status, total: o.total, created: new Date(o.created_at).toLocaleString() })));
    }).catch((error: any) => notify(error.message));
  }, [page, token, request]);
  useEffect(() => { localStorage.setItem("twiggy-favorites", JSON.stringify(favorites)); }, [favorites]);

  const filteredRestaurants = useMemo(() => restaurants.filter(r => `${r.name} ${r.cuisine} ${r.city}`.toLowerCase().includes(search.toLowerCase()) && (category === "All" || r.cuisine.toLowerCase().includes(category.toLowerCase()))), [restaurants, search, category]);
  const favoriteDishes = useMemo(() => dishes.filter(d => favorites.includes(d.id)), [dishes, favorites]);
  const toggleFavorite = (id: string) => setFavorites(current => current.includes(id) ? current.filter(x => x !== id) : [...current, id]);

  async function sendMessage(text = message) {
    if (!text.trim() || !token) return;
    setMessage(""); setChat(current => [...current, { role: "you", text }]); setLoading(true);
    try { const data = await request("/api/chat", { message: text }); setAiMode(data.mode === "gemini" ? `Gemini AI · ${data.model}` : "Basic matching · Gemini key not configured"); setChat(current => [...current, { role: "genie", text: data.reply }]); setSuggestions(data.suggestions || []); setPage("Genie AI"); }
    catch (error: any) { notify(error.message); }
    finally { setLoading(false); }
  }
  async function addDish(dish: Dish) {
    try { await request("/api/tools/add_to_cart", { dish_id: dish.id, quantity: 1 }); await refreshCart(); notify(`${dish.name} added to your cart.`); }
    catch (error: any) { notify(error.message); }
  }
  async function changeQuantity(dish: Dish, delta: number) {
    try { await request("/api/tools/update_cart", { dish_id: dish.id, quantity: Math.max(0, (dish.quantity || 1) + delta) }); await refreshCart(); }
    catch (error: any) { notify(error.message); }
  }
  async function checkoutPreview() { try { setPreview(await request("/api/tools/preview_order", {})); } catch (error: any) { notify(error.message); } }
  async function placeOrder() {
    if (!preview?.confirmation_id) return;
    try {
      const result = await request("/api/tools/place_order", { confirmation_id: preview.confirmation_id, high_value_confirmed: preview.total > 2000 });
      setOrderId(result.order_id); setOrders(current => [{ id: result.order_id, status: result.status, total: result.total, created: new Date().toLocaleString() }, ...current]);
      setPreview(null); await refreshCart(); setPage("My Orders"); notify("Your order has been placed. Thank you!");
    } catch (error: any) { notify(error.message); }
  }
  async function trackOrder(id: string) { try { const data = await request("/api/tools/track_order", { order_id: id }); setOrders(current => current.map(o => o.id === id ? { ...o, status: data.status } : o)); notify(`Order status: ${data.status.replace(/_/g, " ")}`); } catch (error: any) { notify(error.message); } }

  const allDishes = [...suggestions, ...menu];
  const uniqueDishes = allDishes.filter((dish, index, self) => self.findIndex(x => x.id === dish.id) === index);
  useEffect(() => { setDishes(current => { const merged = [...current, ...uniqueDishes]; return merged.filter((d, i) => merged.findIndex(x => x.id === d.id) === i); }); }, [suggestions, menu]);

  const DishCard = ({ dish, index = 0 }: { dish: Dish; index?: number }) => (
    <article className="dish-card">
      <div className="dish-photo"><img src={foodImages[index % foodImages.length]} alt={dish.name} loading="lazy"/><button className={`heart ${favorites.includes(dish.id) ? "is-favorite" : ""}`} onClick={() => toggleFavorite(dish.id)} aria-label="Save favorite">{favorites.includes(dish.id) ? "♥" : "♡"}</button><span className={`veg-dot ${dish.veg_type === "veg" ? "veg" : "nonveg"}`}/></div>
      <div className="dish-info"><div className="dish-title"><h3>{dish.name}</h3><span className="rating">★ {dish.rating?.toFixed(1) || "4.2"}</span></div><p>{dish.restaurant || selectedRestaurant?.name || "Freshly prepared"}</p><div className="dish-meta"><b>₹{dish.price}</b><span>♨ {dish.prep_minutes || 20} min</span></div>{dish.blocked_reason ? <span className="blocked">{dish.blocked_reason}</span> : <button className="add-button" onClick={() => addDish(dish)}>Add <span>＋</span></button>}</div>
    </article>
  );

  const RestaurantCard = ({ restaurant, index }: { restaurant: Restaurant; index: number }) => (
    <button className="restaurant-card" onClick={() => loadMenu(restaurant)}>
      <div className="restaurant-photo"><img src={restaurantImages[index % restaurantImages.length]} alt={restaurant.name} loading="lazy"/><span className={restaurant.is_open ? "open-tag" : "closed-tag"}>{restaurant.is_open ? "Open now" : "Closed"}</span><span className="delivery-tag">20–30 min</span></div>
      <div className="restaurant-info"><div className="restaurant-name"><h3>{restaurant.name}</h3><span className="rating">★ {restaurant.rating.toFixed(1)}</span></div><p>{restaurant.cuisine} · {restaurant.city}</p><div className="restaurant-bottom"><span>₹{restaurant.price_band * 150} for two</span><span>View menu ↗</span></div></div>
    </button>
  );

  const pageTitle = selectedRestaurant && page === "Explore" ? selectedRestaurant.name : page;
  return <div className="app-shell">
    <aside className="sidebar">
      <button className="brand" onClick={() => { setPage("Home"); setSelectedRestaurant(null); }}><span className="brand-mark">✦</span><span><strong>Twiggy<span> Genie</span></strong><small>FOOD, MADE PERSONAL</small></span></button>
      <div className="sidebar-label">MENU</div>
      <nav>{navMain.map(item => <button key={item.label} className={`nav-item ${page === item.label ? "active" : ""}`} onClick={() => { setPage(item.label); if (item.label !== "Explore") setSelectedRestaurant(null); }}><span className="nav-icon">{item.icon}</span>{item.label}{item.label === "My Cart" && cart.items.length > 0 && <em>{cart.items.reduce((n, d) => n + (d.quantity || 1), 0)}</em>}</button>)}</nav>
      <div className="sidebar-label account-label">ACCOUNT</div>
      <nav>{navAccount.map(item => <button key={item.label} className={`nav-item ${page === item.label ? "active" : ""}`} onClick={() => setPage(item.label)}><span className="nav-icon">{item.icon}</span>{item.label}</button>)}</nav>
      <div className="sidebar-promo"><div className="promo-spark">✧</div><b>A little magic<br/>in every meal.</b><p>Let Genie find your next favorite.</p><button onClick={() => setPage("Genie AI")}>Chat with Genie <span>→</span></button></div>
      <button className="user-mini" onClick={() => setProfileOpen(!profileOpen)}><span className="user-avatar">S</span><span><b>Food Explorer</b><small>{city}, India</small></span><span className="user-more">···</span></button>
      {profileOpen && <div className="profile-pop"><button onClick={() => { setPage("My Profile"); setProfileOpen(false); }}>My profile</button><button onClick={() => { setPage("Settings"); setProfileOpen(false); }}>Preferences</button></div>}
    </aside>

    <main className="main-area">
      <header className="topbar"><div className="location-select"><span className="pin">⌖</span><span><small>DELIVERING TO</small><select value={city} onChange={e => { const nextCity = e.target.value; setCity(nextCity); if (token) request("/api/profile", { city: nextCity }).catch((error: any) => notify(error.message)); }}>{["Bengaluru", "Mumbai", "Delhi", "Hyderabad", "Chennai", "Pune"].map(x => <option key={x}>{x}</option>)}</select></span><span className="chevron">⌄</span></div><div className="topbar-right"><label className="global-search"><span>⌕</span><input value={search} onChange={e => { setSearch(e.target.value); if (page !== "Explore") setPage("Explore"); }} placeholder="Search restaurants, dishes..."/><kbd>⌘ K</kbd></label><button className="icon-button" onClick={() => setPage("My Orders")} title="Notifications">♧<i/></button><button className="top-avatar" onClick={() => setPage("My Profile")}>S</button></div></header>

      {page === "Home" && <div className="page-content">
        <section className="welcome-row"><div><span className="eyebrow">THURSDAY, YOUR FOOD MOOD AWAITS</span><h1>Good afternoon, <em>Foodie!</em> <span>✦</span></h1><p>What sounds delicious today? Let Genie find something wonderful.</p></div><div className="welcome-chip"><span>✦</span> Your personal food genie</div></section>
        <section className="hero-banner"><div className="hero-copy"><span className="hero-kicker">YOUR CRAVINGS, UNDERSTOOD</span><h2>Hungry for something<br/><i>extraordinary?</i></h2><p>Tell Genie what you're in the mood for. We'll find the perfect bite, just for you.</p><button onClick={() => setPage("Genie AI")}>Ask Genie AI <span>↗</span></button><div className="hero-proof"><span>✦ Personalized picks</span><span>✓ Dietary-aware</span></div></div><div className="hero-food"><div className="food-orbit orbit-one"/><div className="food-orbit orbit-two"/><img src={foodImages[4]} alt="Fresh healthy meal"/><span className="floating-note note-one">♡ Made for you</span><span className="floating-note note-two">✦ Fresh picks</span></div></section>
        <section className="quick-categories"><div className="section-heading"><div><span className="eyebrow">FOLLOW YOUR CRAVINGS</span><h2>What are you in the mood for?</h2></div><button className="text-link" onClick={() => setPage("Explore")}>View all <span>→</span></button></div><div className="category-row">{[{name:"All",emoji:"✨",tone:"peach"},{name:"South Indian",emoji:"🥘",tone:"yellow"},{name:"North Indian",emoji:"🍛",tone:"rose"},{name:"Chinese",emoji:"🥡",tone:"mint"},{name:"Pizza",emoji:"🍕",tone:"lavender"},{name:"Dessert",emoji:"🍰",tone:"blue"}].map(c => <button key={c.name} className={`category-pill ${category === c.name ? "selected" : ""}`} onClick={() => { setCategory(c.name); setPage("Explore"); }}><span className={c.tone}>{c.emoji}</span>{c.name}</button>)}</div></section>
        <section className="section-block"><div className="section-heading"><div><span className="eyebrow">HANDPICKED FOR YOU</span><h2>Popular near you</h2><p>Local favorites worth getting excited about.</p></div><button className="text-link" onClick={() => setPage("Explore")}>Explore restaurants <span>→</span></button></div><div className="restaurant-grid">{restaurants.slice(0, 4).map((r, i) => <RestaurantCard key={r.id} restaurant={r} index={i}/>)}</div></section>
        <section className="genie-strip"><div className="genie-icon">✦</div><div><b>Not sure what to eat?</b><p>Tell Genie your mood, budget or dietary needs. We'll do the delicious thinking.</p></div><button onClick={() => setPage("Genie AI")}>Find my meal <span>→</span></button></section>
      </div>}

      {page === "Explore" && <div className="page-content"><div className="page-heading"><div><span className="eyebrow">DISCOVER SOMETHING DELICIOUS</span><h1>{selectedRestaurant ? "Explore the menu" : "Explore restaurants"}</h1><p>{selectedRestaurant ? `${selectedRestaurant.cuisine} · ${selectedRestaurant.city}` : `Discover delicious places in ${city}.`}</p></div>{selectedRestaurant && <button className="outline-button" onClick={() => setSelectedRestaurant(null)}>← All restaurants</button>}</div>{!selectedRestaurant ? <><div className="filter-row"><div className="filter-chips">{["All", "South Indian", "North Indian", "Chinese", "Pizza", "Dessert"].map(x => <button className={category === x ? "filter-active" : ""} key={x} onClick={() => setCategory(x)}>{x}</button>)}</div><span className="result-count">{filteredRestaurants.length} places to explore</span></div><div className="restaurant-grid explore-grid">{filteredRestaurants.map((r, i) => <RestaurantCard key={r.id} restaurant={r} index={i}/>)}</div></> : <><div className="menu-banner"><img src={restaurantImages[0]} alt="Restaurant"/><div><span className="open-tag">{selectedRestaurant.is_open ? "Open now" : "Closed"}</span><h2>{selectedRestaurant.name}</h2><p>{selectedRestaurant.description}</p><span>★ {selectedRestaurant.rating} · {selectedRestaurant.cuisine} · {selectedRestaurant.city}</span></div></div><div className="section-heading menu-title"><div><h2>Our menu</h2><p>Freshly prepared, just the way you like it.</p></div></div><div className="dish-grid">{menu.map((d, i) => <DishCard key={d.id} dish={d} index={i}/>)}</div></>}</div>}

      {page === "Genie AI" && <div className="page-content genie-page"><div className="page-heading"><div><span className="eyebrow">YOUR PERSONAL FOOD COMPANION</span><h1>Meet <em>Genie</em></h1><p>A little conversation. A lot of delicious possibilities.</p></div><span className="online-pill"><i/> Genie is here</span></div><div className="chat-layout"><section className="chat-window"><div className="chat-top"><span className="genie-avatar">✦</span><div><b>Genie</b><small>{aiMode}</small></div><span className="online-dot"/></div><div className="chat-messages">{chat.map((m, i) => <div key={i} className={`chat-message ${m.role}`}><span className="message-avatar">{m.role === "genie" ? "✦" : "S"}</span><div className="message-body"><small>{m.role === "genie" ? "GENIE" : "YOU"}</small><p>{m.text}</p></div></div>)}{loading && <div className="typing"><span/><span/><span/> Genie is thinking...</div>}</div><div className="prompt-suggestions"><span>TRY ASKING</span>{["Healthy dinner under ₹300", "Spicy vegetarian food", "Jain-friendly meals", "Something sweet"].map(x => <button key={x} onClick={() => sendMessage(x)}>{x}</button>)}</div><form className="chat-compose" onSubmit={e => { e.preventDefault(); sendMessage(); }}><input value={message} onChange={e => setMessage(e.target.value)} placeholder="Tell Genie what you're craving..."/><button disabled={!message.trim() || loading}>↑</button></form><small className="chat-disclaimer">Genie recommendations are checked against your saved dietary and allergy preferences. Always verify ingredients with the restaurant.</small></section><aside className="genie-side"><div className="genie-side-card"><span className="side-spark">✧</span><h3>Let's find your<br/><em>perfect bite.</em></h3><p>I'll help you discover meals that match your taste, mood and lifestyle.</p><div className="genie-benefits"><span>✓ Dietary-aware picks</span><span>✓ Budget-friendly ideas</span><span>✓ Personalized suggestions</span></div></div><div className="recommend-box"><div className="section-heading"><h3>Genie's picks</h3><span>{suggestions.length} found</span></div>{suggestions.length ? suggestions.map((d, i) => <div className="mini-pick" key={d.id}><img src={foodImages[i % foodImages.length]} alt=""/><div><b>{d.name}</b><small>₹{d.price} · ★ {d.rating}</small></div><button onClick={() => addDish(d)}>＋</button></div>) : <p className="muted">Your personalized recommendations will appear here after your first chat.</p>}</div></aside></div></div>}

      {page === "Favorites" && <div className="page-content"><div className="page-heading"><div><span className="eyebrow">YOUR LITTLE BLACK BOOK</span><h1>Saved <em>favorites</em></h1><p>All the delicious things you don't want to forget.</p></div></div>{favoriteDishes.length ? <div className="dish-grid">{favoriteDishes.map((d, i) => <DishCard key={d.id} dish={d} index={i}/>)}</div> : <div className="empty-state"><span>♡</span><h2>Your favorites live here</h2><p>Tap the heart on a dish to save it for later.</p><button onClick={() => setPage("Explore")}>Explore food</button></div>}</div>}

      {page === "My Cart" && <div className="page-content"><div className="page-heading"><div><span className="eyebrow">A GOOD CHOICE IS A GOOD MEAL</span><h1>Your <em>cart</em></h1><p>Review your picks before they make their way to you.</p></div></div><div className="checkout-layout"><section className="cart-list-card">{cart.items.length ? cart.items.map((d, i) => <div className="cart-item" key={d.id}><img src={foodImages[i % foodImages.length]} alt={d.name}/><div className="cart-item-info"><b>{d.name}</b><small>{d.veg_type === "veg" ? "Vegetarian" : "Non-vegetarian"} · {d.restaurant || "Selected restaurant"}</small><strong>₹{d.price}</strong></div><div className="quantity-control"><button onClick={() => changeQuantity(d, -1)}>−</button><b>{d.quantity || 1}</b><button onClick={() => changeQuantity(d, 1)}>＋</button></div></div>) : <div className="empty-state"><span>🛍</span><h2>Your cart is taking a little nap</h2><p>Let's find something delicious to wake it up.</p><button onClick={() => setPage("Explore")}>Explore restaurants</button></div>}</section><aside className="bill-card"><h2>Bill details</h2><div><span>Item total</span><b>₹{cart.subtotal}</b></div><div><span>Delivery fee</span><b>₹{cart.delivery_fee}</b></div><div><span>Taxes & fees</span><b>₹0</b></div><hr/><div className="bill-total"><span>To pay</span><b>₹{cart.total}</b></div><button className="checkout-button" disabled={!cart.items.length} onClick={checkoutPreview}>Review order <span>→</span></button><p className="safe-note">♧ You'll review and confirm before an order is placed.</p>{preview && <div className="preview-box"><b>Ready to place your order?</b><p>Order total: <strong>₹{preview.total}</strong></p><small>This is a confirmation preview. No payment has been taken.</small><button onClick={placeOrder}>Confirm order</button><button className="cancel-preview" onClick={() => setPreview(null)}>Go back</button></div>}</aside></div></div>}

      {page === "My Orders" && <div className="page-content"><div className="page-heading"><div><span className="eyebrow">YOUR FOOD JOURNEY</span><h1>Order <em>history</em></h1><p>All your delicious moments, in one place.</p></div></div>{orders.length ? <div className="orders-list">{orders.map(o => <article className="order-card" key={o.id}><div className="order-icon">▤</div><div className="order-main"><b>Order {o.id.slice(0, 15)}...</b><small>{o.created} · ₹{o.total}</small><span className="status-pill">{o.status.replace(/_/g, " ")}</span></div><button className="outline-button" onClick={() => trackOrder(o.id)}>Track order ↗</button></article>)}</div> : <div className="empty-state"><span>🧾</span><h2>No orders just yet</h2><p>Your next favorite meal is only a few clicks away.</p><button onClick={() => setPage("Explore")}>Find something delicious</button></div>}</div>}

      {page === "My Profile" && <div className="page-content"><div className="page-heading"><div><span className="eyebrow">A LITTLE ABOUT YOU</span><h1>Your <em>profile</em></h1><p>Help Genie make every recommendation feel personal.</p></div></div><div className="settings-card"><div className="profile-header"><span className="profile-avatar-large">S</span><div><h2>Food Explorer</h2><p>Personal food profile · {city}</p></div></div><div className="form-grid"><label>Delivery city<select value={city} onChange={e => setCity(e.target.value)}>{["Bengaluru", "Mumbai", "Delhi", "Hyderabad", "Chennai", "Pune"].map(x => <option key={x}>{x}</option>)}</select></label><label>Diet preference<select value={diet} onChange={e => setDiet(e.target.value)}><option value="veg">Vegetarian</option><option value="jain">Jain</option><option value="eggetarian">Eggetarian</option><option value="nonveg">Non-vegetarian</option></select></label><label>Allergies (comma separated)<input value={allergens} onChange={e => setAllergens(e.target.value)} placeholder="peanut, dairy"/></label><label>Usual meal budget (₹)<input type="number" min="0" value={budget} onChange={e => setBudget(e.target.value)}/></label></div><button className="checkout-button save-profile" onClick={async () => { try { await request("/api/profile", { city, diet, allergens: allergens.split(",").map(x => x.trim()).filter(Boolean), budget: Number(budget) }); notify("Your food preferences have been updated."); await loadRestaurants(); } catch (error: any) { notify(error.message); } }}>Save preferences <span>→</span></button><p className="muted safety-copy">Your dietary preferences help filter recommendations. For serious allergies, always confirm ingredients and cross-contact precautions directly with the restaurant.</p></div></div>}

      {page === "Settings" && <div className="page-content"><div className="page-heading"><div><span className="eyebrow">MAKE IT YOURS</span><h1>App <em>settings</em></h1><p>Manage your Twiggy Genie experience.</p></div></div><div className="settings-card settings-list"><div><span className="setting-icon">♧</span><div><b>Dietary & allergy profile</b><p>Control the food preferences Genie uses for recommendations.</p></div><button onClick={() => setPage("My Profile")}>Manage →</button></div><div><span className="setting-icon">⌖</span><div><b>Delivery location</b><p>Current city: {city}</p></div><button onClick={() => setPage("My Profile")}>Change →</button></div><div><span className="setting-icon">♡</span><div><b>Saved favorites</b><p>{favorites.length} saved dish{favorites.length === 1 ? "" : "es"}.</p></div><button onClick={() => setPage("Favorites")}>View →</button></div><div><span className="setting-icon">✦</span><div><b>About Twiggy Genie</b><p>Your personal food companion. Good food, thoughtfully chosen.</p></div><span className="version-tag">MVP · v1.0</span></div></div></div>}
      <footer className="app-footer"><span>✦ Twiggy Genie</span><span>Made for good food and better choices.</span><span>Need a hand? <button onClick={() => setPage("Genie AI")}>Ask Genie</button></span></footer>
    </main>
    {notice && <div className="toast"><span>✦</span>{notice}<button onClick={() => setNotice("")}>×</button></div>}
  </div>;
}
