import GlowHeading from './GlowHeading';

export default function HeroTitle({ year }) {
  return <GlowHeading as="h1" className="hero-title" lineClassName="hero-title-line"
    lines={[`My ${year}`, 'on Mercor']} inkStops={[1, .93, .68]} />;
}
