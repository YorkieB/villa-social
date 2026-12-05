import Link from 'next/link';
import { useEffect } from 'react';
import { doc } from 'firebase/firestore';
import { useDocument } from '@lib/hooks/useDocument';
import { tweetsCollection } from '@lib/firebase/collections';
import { Tweet } from '@components/tweet/tweet';
import type { RefObject } from 'react';

type ViewParentTweetProps = {
  parentId: string;
  viewTweetRef: RefObject<HTMLElement>;
  depth?: number;
};

export function ViewParentTweet({
  parentId,
  viewTweetRef,
  depth = 0
}: ViewParentTweetProps): JSX.Element | null {
  const { data, loading } = useDocument(doc(tweetsCollection, parentId), {
    includeUser: true,
    allowNull: true
  });

  useEffect(() => {
    if (!loading && depth === 0) viewTweetRef.current?.scrollIntoView();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.id, loading, depth]);

  if (loading) return null;
  if (!data)
    return (
      <div className='px-4 pt-3 pb-2'>
        <p
          className='rounded-2xl bg-main-sidebar-background py-3 px-1 pl-4 
                     text-light-secondary dark:text-dark-secondary'
        >
          This post was deleted by the author.{' '}
          <Link href='/help-center'>
            <a className='custom-underline text-main-accent'>Learn more</a>
          </Link>
        </p>
      </div>
    );

  return (
    <>
      {data.parent?.id && depth < 12 && data.parent.id !== parentId && (
        <ViewParentTweet
          parentId={data.parent.id}
          viewTweetRef={viewTweetRef}
          depth={depth + 1}
        />
      )}
      <Tweet parentTweet {...data} />
    </>
  );
}
