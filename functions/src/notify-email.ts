import { createTransport } from 'nodemailer';
import * as admin from 'firebase-admin';
import { functions, regionalFunctions } from './lib/utils';
import { EMAIL_API, EMAIL_API_PASSWORD, TARGET_EMAIL } from './lib/env';
import type { Tweet, User } from './types';

if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();

export const notifyEmail = regionalFunctions.firestore
  .document('tweets/{tweetId}')
  .onCreate(async (snapshot): Promise<void> => {
    try {
      const tweetId = snapshot.id;
      const tweetData = snapshot.data() as Tweet | undefined;

      if (!tweetData) {
        functions.logger.warn(`Tweet ${tweetId} data was undefined`);
        return;
      }

      const { text, createdBy, images, parent } = tweetData;

      // Fetch user safely
      const userSnap = await db.doc(`users/${createdBy}`).get();
      if (!userSnap.exists) {
        functions.logger.warn(`User ${createdBy} not found for tweet ${tweetId}`);
        return;
      }

      const userData = userSnap.data() as User;

      const client = createTransport({
        service: 'Gmail',
        auth: {
          user: EMAIL_API.value(),
          pass: EMAIL_API_PASSWORD.value(),
        },
      });

      // Use environment variable for the domain (much better than hardcoded)
      const appDomain = process.env.NEXT_PUBLIC_APP_URL || 'https://your-domain.com';
      const tweetLink = `${appDomain}/tweet/${tweetId}`;

      const imagesLength = images?.length ?? 0;
      const emailHeader = `New Tweet${parent ? ' reply' : ''} from ${userData.name} (@${userData.username})`;
      const emailText = `${text ?? 'No text provided'}${
        imagesLength > 0 ? ` (${imagesLength} image${imagesLength > 1 ? 's' : ''})` : ''
      }\n\nLink to Tweet: ${tweetLink}\n\n- Firebase Function.`;

      await client.sendMail({
        from: EMAIL_API.value(),
        to: TARGET_EMAIL.value(),
        subject: emailHeader,
        text: emailText,
      });

      functions.logger.info(`Notification email sent for tweet ${tweetId}`);
    } catch (error) {
      functions.logger.error('Error in notifyEmail', error);
    }
  });
