/**
 * What's on the phone's social feed in scene 1. Every account is made up.
 * `avatar` and `art` pick an illustration drawn in src/components/bedroom/feedArt.tsx.
 */

export type AvatarKey = 'you' | 'jules' | 'milo' | 'kickoff' | 'whiskers' | 'latte' | 'ocean';
export type PostArtKey = 'sunset' | 'pizza' | 'soccer' | 'cat' | 'latte' | 'waves';

export interface FeedPost {
  user: string;
  avatar: AvatarKey;
  art: PostArtKey;
  likes: string;
  caption: string;
  comments: string;
  time: string;
}

export const feed = {
  /** App name shown in the phone's top bar. The misspelling is intentional. */
  appName: 'Instargram',

  stories: [
    { user: 'Your story', avatar: 'you' },
    { user: 'jules.on.film', avatar: 'jules' },
    { user: 'milo.eats', avatar: 'milo' },
    { user: 'ocean.notes', avatar: 'ocean' },
    { user: 'kickoff.club', avatar: 'kickoff' },
    { user: 'latte.lab', avatar: 'latte' },
  ] satisfies { user: string; avatar: AvatarKey }[],

  posts: [
    { user: 'jules.on.film', avatar: 'jules', art: 'sunset', likes: '2,481', caption: 'golden hour never misses', comments: 'View all 48 comments', time: '2 hours ago' },
    { user: 'milo.eats', avatar: 'milo', art: 'pizza', likes: '918', caption: 'third slice. no regrets', comments: 'View all 12 comments', time: '3 hours ago' },
    { user: 'whiskers.daily', avatar: 'whiskers', art: 'cat', likes: '5,622', caption: 'he thinks he pays rent here', comments: 'View all 131 comments', time: '4 hours ago' },
    { user: 'kickoff.club', avatar: 'kickoff', art: 'soccer', likes: '1,307', caption: 'weekend fixtures are up. who’s playing?', comments: 'View all 26 comments', time: '5 hours ago' },
    { user: 'latte.lab', avatar: 'latte', art: 'latte', likes: '642', caption: 'tried a heart. close enough', comments: 'View all 9 comments', time: '7 hours ago' },
    { user: 'ocean.notes', avatar: 'ocean', art: 'waves', likes: '3,090', caption: 'low tide, high mood', comments: 'View all 57 comments', time: '1 day ago' },
  ] satisfies FeedPost[],
};
