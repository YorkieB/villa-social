import { useRouter } from 'next/router';
import Head from 'next/head';
import { siteURL } from '@lib/env';

type MainLayoutProps = {
  title: string;
  image?: string;
  description?: string;
};

export function SEO({
  title,
  image,
  description
}: MainLayoutProps): JSX.Element {
  const { asPath } = useRouter();
  const baseUrl = siteURL || 'https://villasocial.app';
  const ogImage = image
    ? image.startsWith('http')
      ? image
      : `${baseUrl}${image}`
    : `${baseUrl}/villa-og.jpg`;

  return (
    <Head>
      <title>{title}</title>
      <meta property='og:site_name' content='Villa Social' />
      <meta property='og:type' content='website' />
      <meta property='og:title' content={title} />
      {description && <meta name='description' content={description} />}
      {description && <meta property='og:description' content={description} />}
      <meta property='og:image' content={ogImage} />
      <meta name='twitter:card' content='summary_large_image' />
      <meta name='twitter:title' content={title} />
      {description && <meta name='twitter:description' content={description} />}
      <meta name='twitter:image' content={ogImage} />
      <meta
        property='og:url'
        content={`${baseUrl}${asPath === '/' ? '' : asPath}`}
      />
    </Head>
  );
}
