import { storeKey } from "../runtime.js";
import { newId } from "../shared/dates.js";

/* Файлы лежат в этом браузере (IndexedDB): в аккаунт уходят только их имена.
   Интерфейс тот же, что у облачного хранилища, поэтому его можно подставить вместо этого. */
let opened = null;
function open() {
  return (opened ||= new Promise((ok, fail) => {
    const q = indexedDB.open("woplest.files", 1);
    q.onupgradeneeded = () => q.result.createObjectStore("files");
    q.onsuccess = () => ok(q.result);
    q.onerror = () => {
      opened = null;
      fail(q.error);
    };
  }));
}
async function run(mode, act) {
  const base = await open();
  return new Promise((ok, fail) => {
    const tx = base.transaction("files", mode),
      q = act(tx.objectStore("files"));
    tx.oncomplete = () => ok(q.result);
    tx.onerror = tx.onabort = () => fail(tx.error);
  });
}
const key = (id) => storeKey + "/" + id;
export const localFiles =
  typeof indexedDB === "undefined"
    ? null
    : {
        local: true,
        async upload(f) {
          const id = newId();
          /* сначала читаем целиком: Safari теряет ссылку на выбранный файл */
          const data = await f.arrayBuffer();
          await run("readwrite", (s) =>
            s.put({ data, type: f.type || "" }, key(id)),
          );
          navigator.storage?.persist?.().catch(() => {});
          return { id, url: "", sizeBytes: f.size, contentType: f.type };
        },
        /** Файл или null, если он прикреплён на другом устройстве. */
        async get(id) {
          const r = await run("readonly", (s) => s.get(key(id)));
          return r ? new Blob([r.data], { type: r.type }) : null;
        },
        delete: (id) => run("readwrite", (s) => s.delete(key(id))),
      };
