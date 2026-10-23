import type {Metadata} from 'next';
import localFont from 'next/font/local';
import './globals.css';
const sourceSans = localFont({src:'../../public/fonts/source-sans-3.ttf',variable:'--font-source',display:'swap',weight:'200 900'});
const fraunces = localFont({src:'../../public/fonts/fraunces.ttf',variable:'--font-fraunces',display:'swap',weight:'100 900'});
export const metadata:Metadata={title:'CampusBridge AI · Campus support, connected',description:'Ask a campus question, track your request and stay connected with your support team. A transparent student helpdesk pilot.'};
export default function RootLayout({children}:{children:React.ReactNode}) {return <html lang="en" className={`${sourceSans.variable} ${fraunces.variable}`}><body><a className="skip-link" href="#main">Skip to content</a>{children}</body></html>;}
