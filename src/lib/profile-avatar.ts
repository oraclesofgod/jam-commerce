import type { SupabaseClient, User } from "@supabase/supabase-js";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { saveCustomerIdentity } from "@/lib/customer-identity";

const BUCKET="jam-customer-media";
const AVATAR_DB="jam-private-avatar-cache-v1";
const AVATAR_STORE="images";
const PREVIEW_PREFIX="jam-customer-avatar-preview-v1:";
const avatarObjectUrls=new Map<string,string>();

function openAvatarCache():Promise<IDBDatabase|null>{
 if(typeof indexedDB==="undefined")return Promise.resolve(null);
 return new Promise(resolve=>{const request=indexedDB.open(AVATAR_DB,1);request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains(AVATAR_STORE))request.result.createObjectStore(AVATAR_STORE);};request.onsuccess=()=>resolve(request.result);request.onerror=()=>resolve(null);});
}
async function readCachedAvatar(path:string):Promise<Blob|null>{
 const db=await openAvatarCache();if(!db)return null;
 return new Promise(resolve=>{const request=db.transaction(AVATAR_STORE,"readonly").objectStore(AVATAR_STORE).get(path);request.onsuccess=()=>resolve(request.result instanceof Blob?request.result:null);request.onerror=()=>resolve(null);});
}
async function writeCachedAvatar(path:string,blob:Blob):Promise<void>{
 const db=await openAvatarCache();if(!db)return;
 await new Promise<void>(resolve=>{const tx=db.transaction(AVATAR_STORE,"readwrite");tx.objectStore(AVATAR_STORE).put(blob,path);tx.oncomplete=()=>resolve();tx.onerror=()=>resolve();tx.onabort=()=>resolve();});
}
async function persistAvatarPreview(path:string,blob:Blob):Promise<void>{
 if(typeof window==="undefined")return;
 try{
  let bitmap:ImageBitmap|undefined;
  if(typeof createImageBitmap==="function")bitmap=await createImageBitmap(blob);
  const canvas=document.createElement("canvas");canvas.width=112;canvas.height=112;
  const context=canvas.getContext("2d");if(!context)return;
  context.clearRect(0,0,112,112);
  const drawContained=(source:CanvasImageSource,width:number,height:number)=>{
   if(!width||!height)return;
   const scale=Math.min(112/width,112/height);
   const drawWidth=width*scale,drawHeight=height*scale;
   context.drawImage(source,(112-drawWidth)/2,(112-drawHeight)/2,drawWidth,drawHeight);
  };
  if(bitmap){
   drawContained(bitmap,bitmap.width,bitmap.height);bitmap.close();
  }else{
   const objectUrl=URL.createObjectURL(blob);
   try{const image=new Image();await new Promise<void>((resolve,reject)=>{image.onload=()=>resolve();image.onerror=()=>reject(new Error("Avatar preview failed"));image.src=objectUrl;});drawContained(image,image.naturalWidth,image.naturalHeight);}finally{URL.revokeObjectURL(objectUrl);}
  }
  let data=canvas.toDataURL("image/webp",0.68);
  if(data.length>90000)data=canvas.toDataURL("image/jpeg",0.58);
  if(data.length<120000)localStorage.setItem(PREVIEW_PREFIX+path,data);
 }catch{}
}
export async function cacheProfileAvatarPreview(path:string,blob:Blob):Promise<void>{await persistAvatarPreview(path,blob);}
function avatarBlobUrl(path:string,blob:Blob):string{const previous=avatarObjectUrls.get(path);if(previous)return previous;const url=URL.createObjectURL(blob);avatarObjectUrls.set(path,url);return url;}
async function refreshAvatarCache(client:SupabaseClient,path:string):Promise<string>{
 const {data,error}=await client.storage.from(BUCKET).createSignedUrl(path,60*30);
 if(error||!data?.signedUrl)return "";
 const response=await fetch(data.signedUrl,{cache:"no-store"});if(!response.ok)return "";
 const blob=await response.blob();if(!blob.type.startsWith("image/"))return "";
 await writeCachedAvatar(path,blob);
 await persistAvatarPreview(path,blob);
 return avatarBlobUrl(path,blob);
}
const PUBLIC_MARKER="/object/public/"+BUCKET+"/";
export function profileAvatarPath(value:unknown):string{
 if(typeof value!=="string"||!value.trim())return "";
 const raw=value.trim(),markerIndex=raw.indexOf(PUBLIC_MARKER);
 if(markerIndex>=0){const encoded=raw.slice(markerIndex+PUBLIC_MARKER.length).split(/[?#]/,1)[0];try{return decodeURIComponent(encoded);}catch{return encoded;}}
 if(/^https?:\/\//i.test(raw)||raw.startsWith("data:"))return "";
 return raw.replace(/^\/+/,"");
}
export async function createProfileAvatarUrl(client:SupabaseClient,value:unknown):Promise<string>{
 const path=profileAvatarPath(value);if(!path)return "";
 const cached=await readCachedAvatar(path);
 if(cached){void persistAvatarPreview(path,cached);void refreshAvatarCache(client,path);return avatarBlobUrl(path,cached);}
 return refreshAvatarCache(client,path);
}
export async function migrateLegacyProfileAvatar(user:User):Promise<User>{
 if(typeof window==="undefined")return user;
 const supabase=getSupabaseBrowserClient();let legacy="";
 try{legacy=localStorage.getItem("jam-profile-avatar")||"";}catch{return user;}
 if(!legacy)return user;
 if(profileAvatarPath(user.user_metadata?.avatar_url)){try{localStorage.removeItem("jam-profile-avatar");}catch{}return user;}
 if(!legacy.startsWith("data:image/"))return user;
 try{
  const response=await fetch(legacy);if(!response.ok)return user;const blob=await response.blob();
  const mime=["image/jpeg","image/png","image/webp"].includes(blob.type)?blob.type:"image/jpeg";
  const extension=mime==="image/png"?"png":mime==="image/webp"?"webp":"jpg";
  const path=user.id+"/profile-migrated-"+Date.now()+"."+extension;
  const {error:uploadError}=await supabase.storage.from(BUCKET).upload(path,blob,{contentType:mime,cacheControl:"3600"});if(uploadError)return user;
  await persistAvatarPreview(path,blob);
  const {data:updated,error:updateError}=await supabase.auth.updateUser({data:{avatar_url:path}});if(updateError||!updated.user)return user;
  await supabase.from("customer_profiles").update({avatar_path:path,updated_at:new Date().toISOString()}).eq("id",user.id);
  try{localStorage.removeItem("jam-profile-avatar");}catch{}
  saveCustomerIdentity(updated.user);return updated.user;
 }catch{return user;}
}
