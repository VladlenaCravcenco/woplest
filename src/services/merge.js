export function isObj(x) {
  return x && typeof x === "object" && !Array.isArray(x);
}
export function idArr(a) {
  return (
    Array.isArray(a) &&
    a.length > 0 &&
    a.every(function (x) {
      return isObj(x) && x.id != null;
    })
  );
}
export function canon(x) {
  if (Array.isArray(x)) return "[" + x.map(canon).join(",") + "]";
  if (x && typeof x === "object")
    return (
      "{" +
      Object.keys(x)
        .sort()
        .map(function (k) {
          return JSON.stringify(k) + ":" + canon(x[k]);
        })
        .join(",") +
      "}"
    );
  var j = JSON.stringify(x);
  return j === undefined ? "null" : j;
}
export function same(a, b) {
  return canon(a) === canon(b);
}
export function merge3(b, l, r) {
  if (same(l, r)) return l;
  if (b === undefined) b = null;
  if (isObj(l) && isObj(r)) {
    var bb = isObj(b) ? b : {},
      out = {};
    Object.keys(r)
      .concat(Object.keys(l))
      .forEach(function (k) {
        if (k in out) return;
        if (!(k in l)) {
          if (k in bb && same(bb[k], r[k])) return;
          out[k] = r[k];
          return;
        } /* удалено локально */
        if (!(k in r)) {
          if (k in bb && same(bb[k], l[k])) return;
          out[k] = l[k];
          return;
        } /* удалено удалённо */
        out[k] = merge3(bb[k], l[k], r[k]);
      });
    return out;
  }
  if (
    Array.isArray(l) &&
    Array.isArray(r) &&
    (idArr(l) || l.length === 0) &&
    (idArr(r) || r.length === 0)
  ) {
    var ba = Array.isArray(b) ? b : [],
      bm = {},
      lm = {},
      rm = {};
    ba.forEach(function (x) {
      if (x && x.id != null) bm[x.id] = x;
    });
    l.forEach(function (x) {
      lm[x.id] = x;
    });
    r.forEach(function (x) {
      rm[x.id] = x;
    });
    var res = [];
    r.forEach(function (x) {
      if (x.id in lm) res.push(merge3(bm[x.id], lm[x.id], x));
      else if (!(x.id in bm)) res.push(x); /* добавлено удалённо */
      /* иначе: удалено локально */
    });
    l.forEach(function (x) {
      if (!(x.id in rm) && !(x.id in bm)) res.push(x);
    }); /* добавлено локально */
    return res;
  }
  /* скаляры и массивы без id: если локально не менялось — берём удалённое */
  return same(l, b) ? r : l;
}
