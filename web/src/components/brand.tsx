import Image from 'next/image';
import Link from 'next/link';

export function Brand({compact = false}: {compact?: boolean}) {
  return <Link href="/" className={`brand${compact ? ' brand-compact' : ''}`} aria-label="CampusBridge AI home">
    <span className="crest-frame"><Image src="/images/rgmcet-crest.png" alt="RGMCET crest" width={45} height={45} sizes="45px"/></span>
    <span className="brand-copy"><span className="brand-name">CampusBridge <span>AI</span></span><span className="brand-college">RGMCET · Student support pilot</span></span>
  </Link>;
}
