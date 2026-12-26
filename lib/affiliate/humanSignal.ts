/**
 * "A person touched this page" marker, used by /go/[partner].
 *
 * Bot networks follow our /go/ links with real browser user agents and our own
 * Referer, so both old checks passed and they reached partners as clicks. A real
 * visitor taps, clicks or types before a link opens; a link follower does not.
 * The cookie holds no identifier.
 */
export const HUMAN_COOKIE = 'vp_h'

export const HUMAN_SIGNAL_SCRIPT = `(function(){if(navigator.webdriver)return;function m(e){if(e.isTrusted)document.cookie='${HUMAN_COOKIE}=1; Max-Age=1800; Path=/; SameSite=Lax'}['pointerdown','touchstart','keydown','click','auxclick','contextmenu'].forEach(function(t){document.addEventListener(t,m,{capture:true,passive:true})})})()`
