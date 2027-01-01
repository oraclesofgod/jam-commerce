const DB_NAME="jam-customer-data-v1";
const STORE_NAME="records";
function openCustomerCache():Promise<IDBDatabase|null>{
 if(typeof indexedDB==="undefined")return Promise.resolve(null);
 return new Promise(resolve=>{const request=indexedDB.open(DB_NAME,1);request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains(STORE_NAME))request.result.createObjectStore(STORE_NAME);};request.onsuccess=()=>resolve(request.result);request.onerror=()=>resolve(null);});
}
export async function readCustomerDataCache<T>(userId:string,key:string):Promise<T|null>{
 const db=await openCustomerCache();if(!db)return null;
 return new Promise(resolve=>{const request=db.transaction(STORE_NAME,"readonly").objectStore(STORE_NAME).get(userId+":"+key);request.onsuccess=()=>resolve(request.result===undefined?null:request.result as T);request.onerror=()=>resolve(null);});
}
export async function writeCustomerDataCache<T>(userId:string,key:string,value:T):Promise<void>{
 const db=await openCustomerCache();if(!db)return;
 await new Promise<void>(resolve=>{const tx=db.transaction(STORE_NAME,"readwrite");tx.objectStore(STORE_NAME).put(value,userId+":"+key);tx.oncomplete=()=>resolve();tx.onerror=()=>resolve();tx.onabort=()=>resolve();});
}
export async function clearCustomerDataCache(userId:string,key?:string):Promise<void>{
 const db=await openCustomerCache();if(!db)return;
 await new Promise<void>(resolve=>{const tx=db.transaction(STORE_NAME,"readwrite"),store=tx.objectStore(STORE_NAME);if(key)store.delete(userId+":"+key);else{const request=store.openCursor();request.onsuccess=()=>{const cursor=request.result;if(cursor){if(String(cursor.key).startsWith(userId+":"))cursor.delete();cursor.continue();}};}tx.oncomplete=()=>resolve();tx.onerror=()=>resolve();tx.onabort=()=>resolve();});
}
