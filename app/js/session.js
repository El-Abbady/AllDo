// session.js: is cloud sync on, who is signed in, and which local storage key holds this user's data.

const SESSION_KEY = 'alldo-session-v1';
/* The URL and key from config.js, cleaned: stray spaces, curly or straight quotes, line breaks and a trailing /rest/v1 are removed. */
function cloudCfg() {
  const c = window.ALLDO_CLOUD || {}, clean = v => String(v || '').replace(/[\u2018\u2019\u201C\u201D'"`]/g, '').trim();
  return { url: clean(c.url).replace(/\s+/g, '').replace(/\/+$/, '').replace(/\/(rest|auth)\/v1$/, ''), key: clean(c.anonKey).replace(/\s+/g, '') };
}
function cloudOn() { const c = cloudCfg(); return !!(c.url && c.key); }

/* What kind of key is it? Reads only the public part of the key, so mistakes can be explained in plain words. */
function keyInfo() {
  const { url, key } = cloudCfg(); let host = ''; try { host = new URL(url).hostname; } catch (e) {}
  const i = { host, len: key.length, kind: 'unknown', role: '', ref: '', shown: key.length > 14 ? key.slice(0, 8) + '…' + key.slice(-4) : key };
  if (key.startsWith('sb_publishable_')) i.kind = 'publishable';
  else if (key.startsWith('sb_secret_')) i.kind = 'secret';
  else if (key.split('.').length === 3) { try { const p = JSON.parse(atob(key.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); i.kind = 'jwt'; i.role = p.role || ''; i.ref = p.ref || ''; } catch (e) {} }
  if (i.kind === 'secret' || i.role === 'service_role') i.shown = 'hidden';
  return i;
}
function configProblems() {
  const i = keyInfo(), url = cloudCfg().url, out = [];
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.(co|in)$/i.test(url) && !/^https?:\/\/(localhost|127\.0\.0\.1)/.test(url)) out.push('The project URL should look like https://abcdefgh.supabase.co (nothing after .co).');
  if (i.kind === 'secret' || i.role === 'service_role') out.push('This is the secret key. Use the anon public key (or the publishable key) and keep the secret key private.');
  else if (i.kind === 'unknown') out.push('The key does not look like a Supabase key. The anon public key starts with eyJ and is about 200 characters long; a publishable key starts with sb_publishable_. Yours has ' + i.len + ' characters.');
  else if (i.kind === 'jwt' && i.role && i.role !== 'anon') out.push('This key has the role "' + i.role + '". Use the key named anon public.');
  if (i.kind === 'jwt' && i.ref && i.host && !i.host.startsWith(i.ref + '.')) out.push('The key belongs to project "' + i.ref + '" but the URL is for "' + i.host.split('.')[0] + '". Copy the URL and the key from the same project.');
  return out;
}
function sessionGet() { try { return JSON.parse(localStorage.getItem(SESSION_KEY)); } catch (e) { return null; } }
/* Each signed-in user gets their own local copy, so people sharing a computer never see each other's data. */
function storeKey() { const s = cloudOn() && sessionGet(); return s ? KEY + ':' + s.user.id : KEY; }
