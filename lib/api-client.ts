export const API=process.env.NEXT_PUBLIC_API_URL||"http://localhost:8000/api/v1";
export type User={id:string;username:string;email:string;timezone:string;theme:string;density:string;is_demo:boolean};
export function token(){return typeof window!=="undefined"?localStorage.getItem("learnspace_access"):null}
export async function api<T>(path:string,init:RequestInit={}):Promise<T>{
  const response=await fetch(`${API}${path}`,{...init,headers:{"Content-Type":"application/json",...(token()?{Authorization:`Bearer ${token()}`}:{}) as Record<string,string>,...init.headers}});
  if(!response.ok){const payload=await response.json().catch(()=>({}));throw new Error(payload.message||"The request could not be completed.")}
  return response.status===204?undefined as T:response.json();
}
