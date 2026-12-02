import Link from 'next/link';

type RichPostTextProps = {
  text: string;
  className?: string;
};

const TOKEN_REGEX = /(#[a-zA-Z0-9_]+|@[a-zA-Z0-9_.-]+|https?:\/\/[^\s]+|www\.[^\s]+)/g;

export function RichPostText({
  text,
  className = 'whitespace-pre-line break-words text-[1rem] leading-[1.55] text-light-primary dark:text-dark-primary'
}: RichPostTextProps): JSX.Element {
  const parts = text.split(TOKEN_REGEX);

  return (
    <p className={className}>
      {parts.map((part, idx) => {
        if (!part) return null;

        if (part.startsWith('#') && part.length > 1) {
          const tag = part.slice(1);
          return (
            <Link href={`/home?tag=${encodeURIComponent(tag)}`} key={idx}>
              <a
                onClick={(e) => e.stopPropagation()}
                className='font-semibold text-main-accent hover:underline'
              >
                {part}
              </a>
            </Link>
          );
        }

        if (part.startsWith('@') && part.length > 1) {
          const handle = part.slice(1);
          return (
            <Link href={`/user/${encodeURIComponent(handle)}`} key={idx}>
              <a
                onClick={(e) => e.stopPropagation()}
                className='font-semibold text-main-accent hover:underline'
              >
                {part}
              </a>
            </Link>
          );
        }

        if (/^(https?:\/\/|www\.)/i.test(part)) {
          const href = part.startsWith('http') ? part : `https://${part}`;
          return (
            <a
              key={idx}
              href={href}
              target='_blank'
              rel='noreferrer'
              onClick={(e) => e.stopPropagation()}
              className='text-main-accent hover:underline'
            >
              {part}
            </a>
          );
        }

        return <span key={idx}>{part}</span>;
      })}
    </p>
  );
}
