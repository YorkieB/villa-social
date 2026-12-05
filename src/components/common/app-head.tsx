import Head from 'next/head';

export function AppHead(): JSX.Element {
  return (
    <Head>
      <title>Villa Social</title>
      <meta
        property='og:title'
        content='Villa Social — Share, connect, and belong'
      />
      <meta
        property='og:description'
        content='Join Villa Social — an open social network to share, connect, and belong.'
      />
      <meta property='og:image' content='https://villasocial.app/villa-og.jpg' />
      <link rel='icon' type='image/svg+xml' href='/favicon.svg' />
      <link rel='manifest' href='/site.webmanifest' key='site-manifest' />
    </Head>
  );
}
