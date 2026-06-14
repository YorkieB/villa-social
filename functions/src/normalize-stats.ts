import * as admin from 'firebase-admin';
import { functions, regionalFunctions } from './lib/utils';
import { bookmarkConverter } from './types';
import type { Tweet } from './types';

if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();

export const normalizeStats = regionalFunctions.firestore
  .document('tweets/{tweetId}')
  .onDelete(async (snapshot): Promise<void> => {
    try {
      const tweetId = snapshot.id;
      const tweetData = snapshot.data() as Tweet | undefined;

      if (!tweetData) {
        functions.logger.warn(`Tweet ${tweetId} data was undefined`);
        return;
      }

      const { userRetweets = [], userLikes = [] } = tweetData;
      const usersStatsToDelete = new Set([...userRetweets, ...userLikes]);

      const batch = db.batch();

      usersStatsToDelete.forEach((userId) => {
        const userStatsRef = db.doc(`users/${userId}/stats/stats`);
        batch.update(userStatsRef, {
          tweets: admin.firestore.FieldValue.arrayRemove(tweetId),
          likes: admin.firestore.FieldValue.arrayRemove(tweetId),
        });
      });

      // Delete bookmarks
      const bookmarksQuery = db
        .collectionGroup('bookmarks')
        .where('id', '==', tweetId)
        .withConverter(bookmarkConverter);

      const docsSnap = await bookmarksQuery.get();

      docsSnap.docs.forEach((doc) => {
        batch.delete(doc.ref);
      });

      await batch.commit();
      functions.logger.info(`Normalized stats for deleted tweet ${tweetId}`);
    } catch (error) {
      functions.logger.error('Error in normalizeStats', error);
    }
  });
