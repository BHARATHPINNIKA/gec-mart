import { supabase } from '@/app/supabase';

// VAPID public key (the public key you generated in Step 1)
const VAPID_PUBLIC_KEY = 'BAWj_GUXgvBy7cZATYc0aNQJE72R7uOTIcf2tRx3OWV4UghL8kdRAGyfztz-Qr2aIsd8jTlVGrt4zmhNrUl01Qk';

// Convert Base64 URL-safe string to Uint8Array (required by pushManager.subscribe)
function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function subscribeToPush() {
  // 1. Check browser support
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    console.warn('This browser does not support push notifications');
    return null;
  }

  // 2. Register Service Worker
  const registration = await navigator.serviceWorker.register('/sw.js');
  await navigator.serviceWorker.ready;

  // 3. Check if already subscribed
  let subscription = await registration.pushManager.getSubscription();

  // 4. If not subscribed, request permission and subscribe
  if (!subscription) {
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      console.warn('User denied notification permission');
      return null;
    }

    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
    });
  }

  // 5. Get logged-in user's email
  const { data: { user } } = await supabase.auth.getUser();

  // 6. Serialize subscription properly (preserve keys)
  const subJSON = subscription.toJSON ? subscription.toJSON() : {
    endpoint: subscription.endpoint,
    keys: {
      p256dh: subscription.keys?.p256dh,
      auth: subscription.keys?.auth,
    },
  };

  // 7. Send subscription + user email to backend for saving
  await fetch('/api/save-subscription', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      endpoint: subJSON.endpoint,
      keys: {
        p256dh: subJSON.keys?.p256dh,
        auth: subJSON.keys?.auth,
      },
      user_email: user?.email || null,
    }),
  });

  return subscription;
}