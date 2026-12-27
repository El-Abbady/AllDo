// merge.js: three-way merge used by cloud sync. Pure functions, no screen or network code.
// merge3(base, local, remote): base is the last copy this device and the cloud agreed on.
// Changes made on either side are kept. If both sides changed the same single value, this device wins.

const mIsObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const mStable = v => JSON.stringify(v, (k, x) => mIsObj(x) ? Object.keys(x).sort().reduce((o, key) => (o[key] = x[key], o), {}) : x);
const mSame = (a, b) => mStable(a) === mStable(b);

function merge3(base, local, remote) {
  if (mSame(local, remote)) return local;
  if (mSame(local, base)) return remote;          // only the cloud changed
  if (mSame(remote, base)) return local;          // only this device changed
  if (mIsObj(local) && mIsObj(remote)) {
    const out = {}, b = mIsObj(base) ? base : {};
    new Set([...Object.keys(local), ...Object.keys(remote)]).forEach(k => {
      const inL = k in local, inR = k in remote;
      if (inL && inR) out[k] = merge3(b[k], local[k], remote[k]);
      else if (inL) { if (!(k in b) || !mSame(local[k], b[k])) out[k] = local[k]; }     // else the cloud deleted it
      else if (!(k in b) || !mSame(remote[k], b[k])) out[k] = remote[k];                // else this device deleted it
    });
    return out;
  }
  if (Array.isArray(local) && Array.isArray(remote)) {
    const b = Array.isArray(base) ? base : [];
    const keyed = a => a.every(x => mIsObj(x) && x.id !== undefined);
    if (keyed(local) && keyed(remote) && keyed(b)) {          // lists of things with an id: habits, to-dos, lists, alarms
      const get = a => new Map(a.map(x => [x.id, x])), mb = get(b), ml = get(local), mr = get(remote), ids = [];
      [...remote, ...local].forEach(x => { if (!ids.includes(x.id)) ids.push(x.id); });
      const out = [];
      ids.forEach(id => {
        const l = ml.get(id), r = mr.get(id), s = mb.get(id);
        if (l && r) out.push(merge3(s, l, r));
        else if (l) { if (!s || !mSame(l, s)) out.push(l); }   // deleted in the cloud, unchanged here: stays deleted
        else if (r) { if (!s || !mSame(r, s)) out.push(r); }
      });
      return out;
    }
    const has = (a, x) => a.some(y => mSame(x, y)), out = [];  // plain lists: dates, numbers, focus sessions
    [...remote, ...local].forEach(x => {
      if (has(out, x)) return;
      const inB = has(b, x), inL = has(local, x), inR = has(remote, x);
      if ((inL && inR) || (!inB && (inL || inR))) out.push(x);
    });
    return out;
  }
  return local;
}
