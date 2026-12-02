import { VillaLogo } from '@components/ui/villa-logo';
import { SEO } from './seo';

export function Placeholder(): JSX.Element {
  return (
    <main className='flex min-h-screen items-center justify-center'>
      <SEO
        title='Villa Social'
        description='Your place in the music. Join Villa Social by KM Music Group.'
        image='/home.png'
      />
      <i>
        <VillaLogo size={80} />
      </i>
    </main>
  );
}
