import Head from 'next/head';

export function AppHead(): JSX.Element {
  return (
    <Head>
      <title>Villa Social</title>
      <meta name='og:title' content='Villa Social — Your place in the music' />
      <link rel='icon' type='image/svg+xml' href='/favicon.svg' />
      <link rel='manifest' href='/site.webmanifest' key='site-manifest' />
    </Head>
  );
}
