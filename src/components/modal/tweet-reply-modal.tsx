import Link from 'next/link';
import { Input } from '@components/input/input';
import { Tweet } from '@components/tweet/tweet';
import type { TweetProps } from '@components/tweet/tweet';

type TweetReplyModalProps = {
  tweet: TweetProps;
  closeModal: () => void;
};

export function TweetReplyModal({
  tweet,
  closeModal
}: TweetReplyModalProps): JSX.Element {
  return (
    <Input
      modal
      replyModal
      parent={{ id: tweet.id, username: tweet.user.username }}
      closeModal={closeModal}
    >
      <Tweet modal parentTweet {...tweet} />
      {tweet.userReplies > 0 && (
        <div className='border-b border-light-border px-4 py-2 dark:border-dark-border'>
          <Link href={`/post/${tweet.id}`}>
            <a
              onClick={closeModal}
              className='text-xs font-semibold text-main-accent hover:underline'
            >
              View {tweet.userReplies}{' '}
              {tweet.userReplies === 1 ? 'reply' : 'replies'} in thread →
            </a>
          </Link>
        </div>
      )}
    </Input>
  );
}
