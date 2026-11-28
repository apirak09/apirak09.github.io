const DATABASE = 'scrollback-local-v1';
let connection;
function open() {
  if (!connection) connection = new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => request.result.createObjectStore('archive');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => { connection = null; reject(request.error); };
    request.onblocked = () => { connection = null; reject(new Error('Local storage is blocked by another tab.')); };
  });
  return connection;
}
export async function loadArchive() {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('archive', 'readonly');
    const request = tx.objectStore('archive').get('current');
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
}
export async function saveArchive(value) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('archive', 'readwrite');
    tx.objectStore('archive').put(value, 'current');
    tx.oncomplete = () => resolve();
    tx.onerror = tx.onabort = () => reject(tx.error || new Error('Could not save locally.'));
  });
}
export async function clearArchive() {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('archive', 'readwrite');
    tx.objectStore('archive').clear();
    tx.oncomplete = () => resolve();
    tx.onerror = tx.onabort = () => reject(tx.error || new Error('Could not clear local data.'));
  });
}
