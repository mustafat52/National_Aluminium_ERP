import "./globals.css";
import AuthGate from "./AuthGate";
import PwaRegister from "./PwaRegister";
import MobileTables from "./MobileTables";
export const metadata={title:"National Glass & Aluminium",manifest:"/manifest.webmanifest",icons:{icon:"/icon-192.png",apple:"/apple-touch-icon.png"},appleWebApp:{capable:true,title:"NG System",statusBarStyle:"black-translucent" as const}};
export const viewport={themeColor:"#16222a",width:"device-width",initialScale:1,viewportFit:"cover" as const};
export default function L({children}:{children:React.ReactNode}){return <html lang="en"><body><AuthGate>{children}</AuthGate><PwaRegister/><MobileTables/></body></html>}