import Link from "next/link";

export default function NotFound() {
  return <main className="not-found"><span className="eyebrow">BOGD APARTMENT · 404</span><h1>Хуудас олдсонгүй.</h1><p>The page you are looking for could not be found.</p><Link className="button button-gold" href="/">Нүүр хуудас руу →</Link></main>;
}
