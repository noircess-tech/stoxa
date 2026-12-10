export function resolveMobileLink(value, configuredOrigin=import.meta.env?.VITE_API_URL){
 try{
 const url=new URL(value),origin=new URL(configuredOrigin)
 if(origin.protocol!=='https:'||url.protocol!=='https:'||url.origin!==origin.origin||url.username||url.password)return null
 if(/%2f|%5c|%00|%2e/i.test(url.pathname)||url.pathname.includes('\\\\'))return null
 if(!/^\/(?:workspace(?:\/|$)|organisations\/[a-zA-Z0-9_-]+\/dashboard(?:\/|$)|onboarding\/(?:payment|status)\/)/.test(url.pathname))return null
 return url.pathname+url.search+url.hash
 }catch{return null}
}
