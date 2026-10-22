'use client';
export default function ErrorPage({reset}:{reset:()=>void}){return <main id="main" className="empty-state"><h1>We couldn’t load this page</h1><p>Your saved requests are still in your account. Please try again.</p><button className="button" onClick={reset}>Try again</button></main>;}
