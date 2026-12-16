import Link from "next/link";
export default function NotFound() { return <section className="empty"><p className="eyebrow">404 / CLIENT NOT FOUND</p><h1>This record isn’t in the workspace.</h1><p>Go back to your client list to choose one of the 80 sample clients.</p><Link href="/clients">Back to clients</Link></section>; }
