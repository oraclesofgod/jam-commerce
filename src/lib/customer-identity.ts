export type CustomerIdentity = { name: string; email: string; avatar: string; avatarPreview?: string; userId?: string };
const KEY = "jam-customer-identity-v1";
const PREVIEW_PREFIX = "jam-customer-avatar-preview-v1:";

export function readCustomerIdentity(): CustomerIdentity | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<CustomerIdentity>;
    if (typeof value.name !== "string" || !value.name.trim()) return null;
    const avatar = typeof value.avatar === "string" ? value.avatar : "";
    let avatarPreview = typeof value.avatarPreview === "string" && value.avatarPreview.startsWith("data:image/") ? value.avatarPreview : "";
    if (!avatarPreview && avatar) {
      const stored = localStorage.getItem(PREVIEW_PREFIX + avatar);
      if (stored?.startsWith("data:image/")) avatarPreview = stored;
    }
    return { name:value.name.trim(),email:typeof value.email==="string"?value.email:"",avatar,avatarPreview,userId:typeof value.userId==="string"?value.userId:undefined };
  } catch { return null; }
}
export function saveCustomerIdentity(user:{id?:string;email?:string;user_metadata?:Record<string,unknown>}|null) {
  if(typeof window==="undefined")return;
  try {
    if(!user){localStorage.removeItem(KEY);return;}
    const metadata=user.user_metadata||{};
    const name=typeof metadata.full_name==="string"?metadata.full_name:typeof metadata.name==="string"?metadata.name:user.email?.split("@")[0]||"";
    if(!name)return;
    // Auth metadata is not the source of truth for private avatar paths.
    // Preserve the same customer's cached path/preview when metadata omits it.
    const previous=readCustomerIdentity();
    const metadataAvatar=typeof metadata.avatar_url==="string"?metadata.avatar_url.trim():"";
    const sameCustomer=Boolean(previous?.userId&&user.id&&previous.userId===user.id);
    const avatar=metadataAvatar||(sameCustomer?previous?.avatar||"":"");
    const storedPreview=avatar?localStorage.getItem(PREVIEW_PREFIX+avatar)||"":"";
    const avatarPreview=storedPreview||(sameCustomer?previous?.avatarPreview||"":"");
    localStorage.setItem(KEY,JSON.stringify({name:name.trim(),email:user.email||"",avatar,avatarPreview,userId:user.id||undefined}));
  }catch{}
}
