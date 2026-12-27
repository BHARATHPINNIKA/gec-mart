import { NextResponse } from 'next/server'
import { supabase } from '@/app/supabase'
import * as webpush from 'web-push'

webpush.setVapidDetails(
  'mailto:your-email@example.com',
  process.env.VAPID_PUBLIC_KEY!,
  process.env.VAPID_PRIVATE_KEY!
)

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const payload = JSON.stringify({
      title: body.title || 'GEC Mart',
      body: body.body || 'New listing available!',
      url: body.url || '/',
    })

    let query = supabase.from('push_subscriptions').select('*')

    // If toEmail is provided, only notify that specific user
    if (body.toEmail) {
      query = query.eq('user_email', body.toEmail)
    }

    const { data: subs, error } = await query

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }

    const results = await Promise.allSettled(
      (subs || []).map((sub) =>
        webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          payload
        )
      )
    )

    return NextResponse.json({
      sent: results.filter((r) => r.status === 'fulfilled').length,
      failed: results.filter((r) => r.status === 'rejected').length,
    })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 })
  }
}