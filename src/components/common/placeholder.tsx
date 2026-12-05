import { VillaLogo } from '@components/ui/villa-logo';
import { SEO } from './seo';

export function Placeholder(): JSX.Element {
  return (
    <main className='flex min-h-screen items-center justify-center'>
      <SEO
        title='Villa Social'
        description='Share, connect, and belong. Join Villa Social by K M Records.'
        image='/villa-og.jpg'
      />
      <i>
        <VillaLogo size={80} />
      </i>
    </main>
  );
}
