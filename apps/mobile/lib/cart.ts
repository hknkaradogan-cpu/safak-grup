// Sepet ve favoriler (cihazda saklanır). Sepetteki her hizmet için ayrı randevu oluşturulur.
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { QuoteInput } from "@safak/pricing";

export interface CartItem { id: string; slug: string; title: string; input: QuoteInput; summary: string; added: string }
const CART = "safak.sepet", FAV = "safak.favoriler";
type L = () => void;
const ls = new Set<L>();
export const onCartChanged = (l: L) => { ls.add(l); return () => { ls.delete(l); }; };
const emit = () => ls.forEach((f) => f());
const read = async <T,>(k: string, d: T): Promise<T> => { try { return JSON.parse((await AsyncStorage.getItem(k)) ?? "null") ?? d; } catch { return d; } };

export const getCart = () => read<CartItem[]>(CART, []);
export async function addToCart(it: Omit<CartItem, "id" | "added">) {
  const l = await getCart();
  const item = { ...it, id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, added: new Date().toISOString() };
  await AsyncStorage.setItem(CART, JSON.stringify([...l, item].slice(-20))); emit(); return item;
}
export async function removeFromCart(id: string) { await AsyncStorage.setItem(CART, JSON.stringify((await getCart()).filter((x) => x.id !== id))); emit(); }

export const getFavorites = () => read<string[]>(FAV, []);
export async function toggleFavorite(slug: string) {
  const l = await getFavorites(); const on = !l.includes(slug);
  await AsyncStorage.setItem(FAV, JSON.stringify(on ? [...l, slug] : l.filter((x) => x !== slug))); emit(); return on;
}

/** Randevu oluşturulunca sepetten düşülecek kalem */
let pending: string | null = null;
export const setPendingCartItem = (id: string | null) => { pending = id; };
export async function consumePendingCartItem() { if (pending) { await removeFromCart(pending); pending = null; } }
