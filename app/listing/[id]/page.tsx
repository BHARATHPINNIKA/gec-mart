'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '../../supabase'
import Chat from './chat'

type Listing = {
  id: string
  title: string
  description: string
  price: number
  category: string
  image_url: string | null
  seller_id: string
  seller_email: string
  status: string
  created_at: string
}

export default function ListingDetailPage() {
  const params = useParams() as { id: string }
  const router = useRouter()
  const id = params.id

  const [listing, setListing] = useState<Listing | null>(null)
  const [loading, setLoading] = useState(true)
  const [currentUser, setCurrentUser] = useState<any>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setCurrentUser(data.user))

    async function fetchListing() {
      const { data, error } = await supabase
        .from('listings')
        .select('*')
        .eq('id', id)
        .single()

      if (error || !data) {
        setLoading(false)
        return
      }
      setListing(data)
      setLoading(false)
    }
    fetchListing()
  }, [id])

  async function markAsSold() {
    if (!listing) return
    const confirmed = confirm('Mark this item as sold?')
    if (!confirmed) return

    const { error } = await supabase
      .from('listings')
      .update({ status: 'sold' })
      .eq('id', listing.id)

    if (error) {
      alert('Could not update: ' + error.message)
    } else {
      setListing({ ...listing, status: 'sold' })
      alert('Marked as sold!')
    }
  }

  async function deleteListing() {
    if (!listing) return
    const confirmed = confirm('Delete this listing permanently?')
    if (!confirmed) return

    setDeleting(true)
    const { error } = await supabase
      .from('listings')
      .delete()
      .eq('id', listing.id)

    if (error) {
      alert('Could not delete: ' + error.message)
      setDeleting(false)
    } else {
      router.push('/')
    }
  }

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
        <p className="text-slate-400">Loading listing...</p>
      </div>
    )
  }

  if (!listing) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 text-center">
        <p className="text-slate-400 mb-4">Listing not found.</p>
        <Link href="/" className="text-violet-400 underline">
          Back to home
        </Link>
      </div>
    )
  }

  const isOwner = currentUser?.id === listing.seller_id

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <Link
        href="/"
        className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition mb-6"
      >
        ← Back to listings
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Image */}
        <div className="relative aspect-square bg-slate-900 rounded-2xl overflow-hidden border border-white/10">
          {listing.image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={listing.image_url}
              alt={listing.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="flex items-center justify-center h-full text-slate-600">
              No image
            </div>
          )}
          {listing.status === 'sold' && (
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
              <span className="text-2xl font-bold text-red-400 uppercase tracking-wider border-2 border-red-400 px-6 py-2 rounded-lg -rotate-12">
                Sold
              </span>
            </div>
          )}
        </div>

        {/* Details */}
        <div>
          <div className="flex items-start justify-between gap-4 mb-2">
            <span className="text-xs uppercase tracking-wider text-violet-400 font-semibold">
              {listing.category}
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-bold text-white mb-4">
            {listing.title}
          </h1>

          <p className="text-3xl font-bold gradient-text mb-6">
            ₹{listing.price.toLocaleString('en-IN')}
          </p>

          <div className="glass rounded-2xl p-5 mb-6">
            <h2 className="text-xs uppercase tracking-wider text-slate-400 mb-2">
              Description
            </h2>
            <p className="text-slate-200 whitespace-pre-wrap leading-relaxed">
              {listing.description}
            </p>
          </div>

          <div className="glass rounded-2xl p-4 mb-6">
            <h2 className="text-xs uppercase tracking-wider text-slate-400 mb-2">
              Seller
            </h2>
            <p className="text-white font-medium">
              {listing.seller_email?.split('@')[0]}
            </p>
            <p className="text-xs text-slate-500">{listing.seller_email}</p>
          </div>

          {isOwner ? (
            <>
              {/* Owner actions */}
              <div className="flex gap-3 mb-4">
                {listing.status === 'available' && (
                  <button
                    onClick={markAsSold}
                    className="flex-1 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white px-6 py-3 rounded-xl font-medium transition shadow-lg shadow-emerald-600/20"
                  >
                    Mark as Sold
                  </button>
                )}
                <button
                  onClick={deleteListing}
                  disabled={deleting}
                  className="flex-1 bg-red-600/20 border border-red-500/40 text-red-300 hover:bg-red-600/30 px-6 py-3 rounded-xl font-medium transition disabled:opacity-50"
                >
                  {deleting ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </>
          ) : (
            <>
              {/* Buyer actions: chat */}
              {listing.seller_id && listing.seller_email && (
                <Chat
                  listingId={listing.id}
                  sellerId={listing.seller_id}
                  sellerEmail={listing.seller_email}
                />
              )}

              {/* Report listing */}
              <div className="mt-4 pt-4 border-t border-white/5 text-center">
                <button
                  onClick={async () => {
                    const reason = prompt('Why are you reporting this listing?')
                    if (!reason) return

                    const { data: { user } } = await supabase.auth.getUser()
                    if (!user) {
                      alert('Please log in to report.')
                      return
                    }

                    const { error } = await supabase.from('reports').insert({
                      listing_id: listing.id,
                      reporter_id: user.id,
                      reason,
                    })

                    if (error) {
                      alert('Could not submit report: ' + error.message)
                    } else {
                      // Notify admin about the report
                      const ADMIN_EMAIL = 'bharathpinnika8078@gmail.com'
                      fetch('/api/send-notification', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          title: 'New report submitted',
                          body: `Listing: ${listing.title} — Reason: ${reason.slice(0, 60)}`,
                          url: `/listing/${listing.id}`,
                          toEmail: ADMIN_EMAIL,
                        }),
                      })

                      alert('Report submitted. Thank you for keeping GEC Mart safe!')
                    }
                  }}
                  className="text-xs text-slate-500 hover:text-red-400 underline transition"
                >
                  Report this listing
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}