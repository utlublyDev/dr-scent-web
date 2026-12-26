/**
 * Cookie names shared by the cart, market selector, language, wishlist, order history and the
 * customer session. Kept out of "use server" modules so both server components and server actions
 * can import them.
 */
export const CART_COOKIE = "drscent_cart_id"
export const REGION_COOKIE = "drscent_region_id"
export const WISHLIST_COOKIE = "drscent_wishlist"
export const SPACE_COOKIE = "drscent_space_id"
export const AUTH_COOKIE = "drscent_auth"
