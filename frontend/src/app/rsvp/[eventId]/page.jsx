"use client";
import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { url } from '@/conf';
import { 
  HiCalendar, 
  HiLocationMarker, 
  HiCheckCircle, 
  HiXCircle, 
  HiMail,
  HiDownload,
  HiEye,
  HiExternalLink,
  HiX,
  HiDocumentText,
  HiSparkles,
  HiLockClosed
} from 'react-icons/hi';
import Link from 'next/link';
import { Logo, PdfViewer, Loading } from '@/components';
import { eventCreatorService } from '@/utils';
import { MAX_NAME_LENGTH } from '@/constants';

const normalizeIndianPhone = (val) => {
  if (!val || typeof val !== 'string') return null;
  const digits = val.replace(/\D/g, '');
  if (digits.length === 10 && /^[6-9]\d{9}$/.test(digits)) return digits;
  if (digits.length === 12 && /^91[6-9]\d{9}$/.test(digits)) return digits.slice(2);
  return null;
};

export default function PublicRSVPPage() {
  const params = useParams();
  const eventId = params?.eventId;

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Invitee identification
  const [guestId, setGuestId] = useState('');
  const [isIdentifiedGuest, setIsIdentifiedGuest] = useState(false);

  // Form fields
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('attending');
  const [headcount, setHeadcount] = useState(1);
  const [dietary, setDietary] = useState('None');
  const [note, setNote] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState('invitation');
  const [pdfPageCount, setPdfPageCount] = useState(0);
  const [imageStage, setImageStage] = useState('primary'); // 'primary' | 'proxy' | 'error'
  const [imageRetryKey, setImageRetryKey] = useState(0);
  const [downloadingMedia, setDownloadingMedia] = useState(false);
  const [mediaActionError, setMediaActionError] = useState('');

  useEffect(() => {
    async function fetchPublicEvent() {
      if (!eventId) return;
      try {
        setLoading(true);

        // Check for personalized RSVP parameters and preview mode
        let searchGuestId = '';
        let searchEmail = '';
        let searchName = '';
        let previewMode = false;
        let storedGuestId = '';
        if (typeof window !== 'undefined') {
          const urlParams = new URLSearchParams(window.location.search);
          searchGuestId = urlParams.get('guestId') || '';
          searchEmail = urlParams.get('email') || '';
          searchName = urlParams.get('name') || '';
          const previewParam = urlParams.get('preview');
          previewMode = previewParam === 'true' || previewParam === '1';
          setIsPreviewMode(previewMode);
          if (!previewMode && !searchGuestId && !searchEmail) {
            try {
              storedGuestId = window.localStorage.getItem(`eventra_rsvp_guest_${eventId}`) || '';
            } catch {
              // ignore storage errors
            }
          }
        }

        const effectiveGuestId = searchGuestId || storedGuestId;
        const queryStr = new URLSearchParams({
          ...(effectiveGuestId && { guestId: effectiveGuestId }),
          ...(searchEmail && { email: searchEmail })
        }).toString();

        const endpoint = `${url}/api/public/event/${eventId}${queryStr ? `?${queryStr}` : ''}`;
        const res = await fetch(endpoint);
        if (!res.ok) {
          throw new Error('Event not found or has been removed.');
        }
        const data = await res.json();
        setEvent(data.event);

        if (data.guest) {
          setGuestId(data.guest.id || effectiveGuestId);
          setName(data.guest.name || searchName);
          setEmail(data.guest.email || searchEmail);
          setPhone(data.guest.phone || '');
          if (data.guest.rsvpStatus && data.guest.rsvpStatus !== 'pending') {
            setStatus(data.guest.rsvpStatus);
            setHeadcount(data.guest.headcount || 1);
            setDietary(data.guest.dietary || 'None');
            setNote(data.guest.note || '');
            setSubmitted(true);
            setMobileTab('rsvp');
          }
          setIsIdentifiedGuest(true);
        } else if (searchName || searchEmail) {
          setGuestId(searchGuestId);
          setName(searchName);
          setEmail(searchEmail);
          if (searchEmail) {
            setIsIdentifiedGuest(true);
          }
        }
      } catch (err) {
        setError(err.message || 'Unable to load event invitation.');
      } finally {
        setLoading(false);
      }
    }
    fetchPublicEvent();
  }, [eventId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isPreviewMode) {
      return;
    }
    if (!name.trim()) {
      alert('Please enter your name.');
      return;
    }

    const trimmedPhone = phone.trim();
    let submittedPhone = trimmedPhone;
    if (!isIdentifiedGuest && trimmedPhone) {
      const normalized = normalizeIndianPhone(trimmedPhone);
      if (!normalized) {
        setPhoneError('Please enter a valid 10-digit Indian phone number (starting with 6–9).');
        return;
      }
      submittedPhone = normalized;
    }
    setPhoneError('');

    setSubmitting(true);
    try {
      const res = await fetch(`${url}/api/public/event/${eventId}/rsvp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          guestId,
          name: name.trim(),
          phone: submittedPhone,
          email: email.trim(),
          rsvpStatus: status,
          headcount: status === 'attending' ? headcount : 0,
          dietary: status === 'attending' ? dietary : 'None',
          note: note.trim()
        })
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        if (res.status === 403) {
          setEvent((prev) => (prev ? { ...prev, rsvpLocked: true } : prev));
        }
        throw new Error(errData?.error || 'Failed to record RSVP. Please try again.');
      }

      const data = await res.json().catch(() => null);
      if (data?.guestId) {
        setGuestId(data.guestId);
        try {
          window.localStorage.setItem(`eventra_rsvp_guest_${eventId}`, data.guestId);
        } catch {
          // ignore storage errors
        }
      }

      setSubmitted(true);
      setMobileTab('rsvp');
    } catch (err) {
      alert(err.message || 'Error submitting RSVP');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <Loading className="bg-zinc-100" />;
  }

  if (error || !event) {
    return (
      <div className="min-h-screen bg-zinc-200 flex items-center justify-center p-4">
        <div className="bg-zinc-100 rounded-2xl p-8 max-w-md w-full shadow-xs text-center border border-zinc-300">
          <div className="w-14 h-14 bg-red-100 text-red-700 rounded-full flex items-center justify-center mx-auto mb-4 text-xl font-bold">
            <HiXCircle size={28} />
          </div>
          <h2 className="text-xl font-bold text-zinc-950 mb-2">Invitation Not Found</h2>
          <p className="text-zinc-600 text-sm mb-6">{error || 'This invitation link may be invalid or expired.'}</p>
          <Link href="/" className="inline-block bg-[#03089a] text-zinc-100 px-6 py-2.5 rounded-xl font-medium text-xs hover:bg-[#020677] transition shadow-xs">
            Go to Eventra Home
          </Link>
        </div>
      </div>
    );
  }

  const todayStr = new Date().toISOString().split('T')[0];
  const isPast = event.date < todayStr;
  const isRsvpLocked = Boolean(event.rsvpLocked);
  const hasInvitationMedia = Boolean(event.invitationMedia?.url);
  const inlineMediaUrl = `${url}/api/public/event/${eventId}/invitation`;
  const downloadMediaUrl = `${url}/api/public/event/${eventId}/invitation?download=1`;

  const mediaHeightClass = 'h-[360px] sm:h-[440px] lg:h-[480px]';
  const resolvedImageUrl = imageStage === 'proxy' ? inlineMediaUrl : event.invitationMedia?.url;

  const handleDownloadInvitation = async () => {
    setMediaActionError('');
    setDownloadingMedia(true);
    try {
      await eventCreatorService.downloadInvitationFile(
        downloadMediaUrl,
        `${event.eventName || 'Invitation'}${event.date ? ` - ${event.date}` : ''}`
      );
    } catch (err) {
      setMediaActionError(err.message || 'Unable to download invitation file right now.');
    } finally {
      setDownloadingMedia(false);
    }
  };

  const renderInvitationMedia = () => {
    if (!event.invitationMedia?.url) return null;
    const isPdf = event.invitationMedia.fileType === 'pdf';

    return (
      <div className="flex flex-col h-full justify-between bg-zinc-50 border border-zinc-200/90 rounded-2xl p-3 sm:p-4">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5 sm:mb-3">
            <div className="flex items-center gap-1.5 text-zinc-900 font-bold text-[11px] sm:text-xs uppercase tracking-wide">
              <span>Official Invitation</span>
            </div>
            {name && (
              <span className="text-[10px] font-semibold text-zinc-600 bg-zinc-200/80 px-2 py-0.5 rounded-full truncate max-w-[150px] sm:max-w-[200px]" title={name}>
                For: {name}
              </span>
            )}
          </div>

          {/* Media Preview Box (Identical fixed responsive height for both PDF & Image) */}
          {isPdf ? (
            <PdfViewer
              src={inlineMediaUrl}
              title={`${event.eventName} Invitation`}
              heightClassName={mediaHeightClass}
              onPagesLoaded={setPdfPageCount}
            />
          ) : imageStage === 'error' ? (
            <div className={`w-full ${mediaHeightClass} rounded-xl border border-zinc-200/90 bg-white flex flex-col items-center justify-center text-center px-4 gap-2.5 text-xs text-zinc-600`}>
              <p className="font-semibold text-zinc-800">Unable to load invitation image from storage.</p>
              <button
                type="button"
                onClick={() => {
                  setImageStage('primary');
                  setImageRetryKey((k) => k + 1);
                }}
                className="px-3 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 border border-zinc-300 text-zinc-800 text-[11px] font-semibold transition cursor-pointer"
              >
                Retry
              </button>
            </div>
          ) : (
            <div 
              onClick={() => setLightboxOpen(true)}
              className={`relative w-full ${mediaHeightClass} rounded-xl overflow-hidden border border-zinc-200/90 bg-white cursor-pointer group shadow-2xs flex items-center justify-center p-2`}
              title="Click to view full screen"
            >
              <img 
                key={imageRetryKey}
                src={resolvedImageUrl} 
                alt={`${event.eventName} Invitation`} 
                onError={() => {
                  setImageStage((prev) => (prev === 'primary' ? 'proxy' : 'error'));
                }}
                className="max-w-full max-h-full w-auto h-auto object-contain group-hover:scale-[1.01] transition-transform duration-200"
              />
              <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-xs font-semibold gap-1.5 transition-opacity backdrop-blur-[1px]">
                <HiEye size={18} />
                <span>Click to View Full Size</span>
              </div>
            </div>
          )}
        </div>

        {/* Action Controls */}
        <div className="mt-3 pt-3 border-t border-zinc-200 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] text-zinc-500 font-medium">
              {isPdf
                ? `PDF Document${pdfPageCount > 1 ? ` • ${pdfPageCount} Pages` : ''}`
                : 'Original Event Card'}
            </span>
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              {!isPdf && imageStage !== 'error' && (
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-semibold text-zinc-700 hover:text-zinc-950 bg-zinc-200/70 hover:bg-zinc-200 px-2.5 sm:px-3 py-1.5 rounded-lg border border-zinc-300 transition cursor-pointer"
                >
                  <HiEye size={14} />
                  <span>Expand</span>
                </button>
              )}
              {isPdf && (
                <a
                  href={inlineMediaUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-semibold text-zinc-700 hover:text-zinc-950 bg-zinc-200/70 hover:bg-zinc-200 px-2.5 sm:px-3 py-1.5 rounded-lg border border-zinc-300 transition cursor-pointer"
                >
                  <HiExternalLink size={14} />
                  <span>Open in Tab</span>
                </a>
              )}
              <button
                type="button"
                disabled={downloadingMedia}
                onClick={handleDownloadInvitation}
                className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-semibold bg-[#03089a] hover:bg-[#020677] text-white px-2.5 sm:px-3 py-1.5 rounded-lg transition cursor-pointer shadow-none disabled:opacity-60"
              >
                <HiDownload size={14} />
                <span>{downloadingMedia ? 'Downloading...' : 'Download'}</span>
              </button>
            </div>
          </div>

          {mediaActionError && (
            <p className="text-[11px] text-red-700 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5">
              {mediaActionError}
            </p>
          )}
        </div>
      </div>
    );
  };

  const renderRSVPContent = () => (
    <div>
      {isPast ? (
        <div className="text-center py-8">
          <div className="w-12 h-12 bg-zinc-100 text-zinc-500 rounded-full flex items-center justify-center mx-auto mb-3">
            <HiCalendar size={22} />
          </div>
          <h3 className="text-base font-bold text-zinc-900">Event has concluded</h3>
          <p className="text-xs text-zinc-500 mt-1">
            This event took place on {event.date}. RSVP responses are now closed.
          </p>
        </div>
      ) : submitted ? (
        <div className="text-center py-4">
          <div className="w-14 h-14 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto mb-3 shadow-xs">
            <HiCheckCircle size={32} />
          </div>
          <h2 className="text-xl font-extrabold text-zinc-950 mb-1">You&apos;ve already responded</h2>
          <p className="text-zinc-600 text-xs sm:text-sm max-w-sm mx-auto mb-5 break-words [overflow-wrap:anywhere]">
            Thank you, <strong className="text-zinc-900 break-words [overflow-wrap:anywhere]">{name}</strong>. Your RSVP response has already been recorded for this event.
          </p>

          <div className="bg-zinc-50 rounded-2xl p-4 max-w-sm mx-auto border border-zinc-200 text-left text-xs mb-5">
            <div className="flex justify-between py-1.5 border-b border-zinc-200">
              <span className="text-zinc-500 font-medium">Your Response:</span>
              <span className={`font-bold capitalize ${status === 'attending' ? 'text-emerald-700' : 'text-red-700'}`}>
                {status === 'attending' ? 'Attending' : 'Declined'}
              </span>
            </div>
            {status === 'attending' && (
              <>
                <div className="flex justify-between py-1.5 border-b border-zinc-200">
                  <span className="text-zinc-500 font-medium">Total Guests:</span>
                  <span className="font-bold text-zinc-900">{headcount} {headcount === 1 ? 'Guest' : 'Guests'}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-zinc-200">
                  <span className="text-zinc-500 font-medium">Dietary:</span>
                  <span className="font-bold text-zinc-900">{dietary}</span>
                </div>
              </>
            )}
            {note && (
              <div className="pt-2 border-t border-zinc-200 mt-2 text-zinc-600 italic break-words [overflow-wrap:anywhere]">
                &quot;{note}&quot;
              </div>
            )}
          </div>

          {isRsvpLocked ? (
            <p className="text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 inline-flex items-center gap-1.5">
              <HiLockClosed size={13} className="shrink-0" />
              <span>RSVPs have been locked by the host. Contact the organizer for any changes.</span>
            </p>
          ) : (
            <button
              type="button"
              onClick={() => setSubmitted(false)}
              className="text-xs font-semibold text-[#03089a] hover:underline cursor-pointer"
            >
              Edit your response
            </button>
          )}
        </div>
      ) : isRsvpLocked ? (
        <div className="text-center py-8">
          <div className="w-12 h-12 bg-amber-50 text-amber-700 border border-amber-200 rounded-full flex items-center justify-center mx-auto mb-3">
            <HiLockClosed size={22} />
          </div>
          <h3 className="text-base font-bold text-zinc-900">RSVPs are currently locked</h3>
          <p className="text-xs text-zinc-500 mt-1 max-w-xs mx-auto">
            The host has closed new RSVP submissions and edits for this event. Please contact the organizer directly if needed.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Identification Banner or Inputs */}
          {isIdentifiedGuest ? (
            <div className="bg-zinc-50 border border-zinc-200/90 rounded-2xl p-3 sm:p-3.5 flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#03089a]/10 text-[#03089a] font-black text-xs sm:text-sm flex items-center justify-center shrink-0">
                  {name ? name.charAt(0).toUpperCase() : 'G'}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                    <span className="text-xs sm:text-sm font-bold text-zinc-900 break-words [overflow-wrap:anywhere] max-w-full">{name}</span>
                    <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 border border-emerald-300 px-1.5 py-0.2 rounded-md shrink-0 inline-flex items-center gap-1">
                      <HiCheckCircle size={12} className="text-emerald-700" />
                      <span>Verified Invitee</span>
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-500 break-all mt-0.5">
                    {email}{email && phone ? ' • ' : ''}{phone}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsIdentifiedGuest(false);
                  setGuestId('');
                  setName('');
                  setEmail('');
                  setPhone('');
                  setPhoneError('');
                  try {
                    window.localStorage.removeItem(`eventra_rsvp_guest_${eventId}`);
                  } catch {
                    // ignore storage errors
                  }
                }}
                className="text-xs font-semibold text-[#03089a] hover:underline shrink-0 cursor-pointer"
              >
                Not you?
              </button>
            </div>
          ) : (
            <div className="space-y-3 p-3 sm:p-4 bg-zinc-50 rounded-2xl border border-zinc-200">
              <p className="text-[11px] text-zinc-600 font-medium">
                Enter your details to register your RSVP with the host.
              </p>
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-[11px] font-bold text-zinc-700 uppercase tracking-wide">
                    Your Full Name <span className="text-red-600">*</span>
                  </label>
                  <span className={`text-[10px] ${name.length >= MAX_NAME_LENGTH ? 'text-red-600 font-bold' : 'text-zinc-400'}`}>
                    {name.length}/{MAX_NAME_LENGTH}
                  </span>
                </div>
                <input
                  type="text"
                  required
                  maxLength={MAX_NAME_LENGTH}
                  placeholder="e.g. Rahul Sharma"
                  value={name}
                  onChange={(e) => setName(e.target.value.slice(0, MAX_NAME_LENGTH))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-300 focus:outline-none focus:border-[#03089a] text-xs font-medium text-zinc-900 bg-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-zinc-700 uppercase tracking-wide mb-1">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={15}
                    placeholder="e.g. 9876543210"
                    value={phone}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPhone(val);
                      if (phoneError && (!val.trim() || normalizeIndianPhone(val))) {
                        setPhoneError('');
                      }
                    }}
                    onBlur={() => {
                      if (phone.trim() && !normalizeIndianPhone(phone)) {
                        setPhoneError('Please enter a valid 10-digit Indian phone number (starting with 6–9).');
                      }
                    }}
                    aria-invalid={Boolean(phoneError)}
                    className={`w-full px-3.5 py-2.5 rounded-xl border focus:outline-none text-xs font-medium text-zinc-900 bg-white ${
                      phoneError ? 'border-red-500 focus:border-red-600' : 'border-zinc-300 focus:border-[#03089a]'
                    }`}
                  />
                  {phoneError && (
                    <p className="text-[11px] text-red-600 font-medium mt-1">{phoneError}</p>
                  )}
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-zinc-700 uppercase tracking-wide mb-1">
                    Email Address (Optional)
                  </label>
                  <input
                    type="email"
                    placeholder="you@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-300 focus:outline-none focus:border-[#03089a] text-xs font-medium text-zinc-900 bg-white"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Will you be attending? */}
          <div>
            <label className="block text-xs font-bold text-zinc-900 mb-2">
              Will you be attending?
            </label>
            
            <div className="grid grid-cols-2 gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => setStatus('attending')}
                className={`flex items-center justify-center gap-1.5 sm:gap-2 py-2.5 sm:py-3 px-2 sm:px-3 rounded-xl border text-[11px] sm:text-xs font-bold transition cursor-pointer ${
                  status === 'attending'
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-500/20'
                    : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
                }`}
              >
                <HiCheckCircle size={17} className={`shrink-0 ${status === 'attending' ? 'text-emerald-700' : 'text-zinc-400'}`} />
                <span>Yes, Attending</span>
              </button>
              <button
                type="button"
                onClick={() => setStatus('declined')}
                className={`flex items-center justify-center gap-1.5 sm:gap-2 py-2.5 sm:py-3 px-2 sm:px-3 rounded-xl border text-[11px] sm:text-xs font-bold transition cursor-pointer ${
                  status === 'declined'
                    ? 'border-red-600 bg-red-50 text-red-800 ring-2 ring-red-500/20'
                    : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
                }`}
              >
                <HiXCircle size={17} className={`shrink-0 ${status === 'declined' ? 'text-red-700' : 'text-zinc-400'}`} />
                <span>Cannot Attend</span>
              </button>
            </div>
          </div>

          {/* Attendance details if attending */}
          {status === 'attending' && (
            <div className="space-y-4 pt-3 border-t border-zinc-200">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-zinc-700 uppercase tracking-wide mb-1">
                    Total Guests (Including You)
                  </label>
                  <select
                    value={headcount}
                    onChange={(e) => setHeadcount(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl border border-zinc-300 focus:outline-none focus:border-[#03089a] text-xs font-medium text-zinc-900 bg-white"
                  >
                    {[1, 2, 3, 4, 5, 6, 8, 10].map(n => (
                      <option key={n} value={n}>{n} {n === 1 ? 'Guest (Just Me)' : 'Guests'}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-zinc-700 uppercase tracking-wide mb-1">
                    Dietary Preference
                  </label>
                  <select
                    value={dietary}
                    onChange={(e) => setDietary(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-zinc-300 focus:outline-none focus:border-[#03089a] text-xs font-medium text-zinc-900 bg-white"
                  >
                    <option value="None">No Restrictions</option>
                    <option value="Vegetarian">Vegetarian</option>
                    <option value="Non-Vegetarian">Non-Vegetarian</option>
                    <option value="Vegan">Vegan</option>
                    <option value="Jain">Jain / Sattvic</option>
                    <option value="Gluten-Free">Gluten-Free</option>
                  </select>
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-[11px] font-bold text-zinc-700 uppercase tracking-wide">
                    Note to the Host (Optional)
                  </label>
                  <span className={`text-[10px] ${note.length >= 250 ? 'text-red-600 font-bold' : 'text-zinc-400'}`}>
                    {note.length}/250
                  </span>
                </div>
                <textarea
                  rows={2}
                  maxLength={250}
                  placeholder="Can't wait to celebrate together!"
                  value={note}
                  onChange={(e) => setNote(e.target.value.slice(0, 250))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-300 focus:outline-none focus:border-[#03089a] text-xs font-medium text-zinc-900 bg-white resize-none"
                />
              </div>
            </div>
          )}

          {status === 'declined' && (
            <div className="pt-2 border-t border-zinc-200">
              <div className="flex justify-between items-center mb-1">
                <label className="block text-[11px] font-bold text-zinc-700 uppercase tracking-wide">
                  Message to the Host (Optional)
                </label>
                <span className={`text-[10px] ${note.length >= 250 ? 'text-red-600 font-bold' : 'text-zinc-400'}`}>
                  {note.length}/250
                </span>
              </div>
              <textarea
                rows={2}
                maxLength={250}
                placeholder="Sorry I can't make it! Wishing you a wonderful event..."
                value={note}
                onChange={(e) => setNote(e.target.value.slice(0, 250))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-300 focus:outline-none focus:border-[#03089a] text-xs font-medium text-zinc-900 bg-white resize-none"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || isPreviewMode}
            className={`w-full font-bold py-3 px-4 rounded-xl transition shadow-xs text-xs sm:text-sm ${
              isPreviewMode
                ? 'bg-zinc-300 text-zinc-600 cursor-not-allowed'
                : 'bg-[#03089a] hover:bg-[#020677] text-white disabled:opacity-60 cursor-pointer'
            }`}
          >
            {isPreviewMode
              ? 'Submissions Disabled in Preview Mode'
              : submitting
                ? 'Submitting RSVP...'
                : 'Confirm RSVP'}
          </button>
        </form>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-zinc-100 py-5 sm:py-10 px-3 sm:px-4 flex flex-col justify-between items-center selection:bg-[#03089a] selection:text-white">
      <div className={`mx-auto w-full transition-all ${hasInvitationMedia ? 'max-w-5xl' : 'max-w-lg'}`}>
        {/* Brand Header */}
        <div className="flex justify-center mb-4 sm:mb-6">
          <Link href="/" className="inline-block hover:opacity-90 transition">
            <Logo />
          </Link>
        </div>

        {/* Invitation & RSVP Card */}
        <div className="bg-white rounded-2xl sm:rounded-3xl shadow-lg shadow-zinc-200/60 overflow-hidden border border-zinc-200 mb-5 sm:mb-6">
          {/* Header Banner */}
          <div className="bg-[#03089a] text-zinc-100 px-4 py-6 sm:px-6 sm:py-8 text-center relative">
            <div className="inline-flex flex-wrap items-center justify-center gap-1.5 bg-white/15 px-2.5 sm:px-3 py-1 rounded-full text-[10px] sm:text-xs font-semibold uppercase tracking-wider mb-2.5 sm:mb-3 backdrop-blur-xs">
              <span>Event Invitation</span>
              {isPreviewMode && (
                <>
                  <span className="text-white/40">•</span>
                  <span className="inline-flex items-center gap-1 text-amber-200" title="Viewing as guest — RSVP submission disabled">
                    <span>Preview Mode</span>
                  </span>
                </>
              )}
            </div>
            <h1 className="text-xl sm:text-3xl font-extrabold tracking-tight text-white mb-1.5 leading-snug break-words [overflow-wrap:anywhere]">
              {event.eventName}
            </h1>
            <p className="text-zinc-300 text-xs sm:text-sm font-medium break-words [overflow-wrap:anywhere]">
              Hosted by <strong className="text-white font-semibold">{event.creatorName}</strong>
            </p>
          </div>

          {/* Event Quick Meta Bar */}
          <div className="bg-zinc-50 px-4 py-3 sm:px-6 sm:py-4 border-b border-zinc-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 text-xs text-zinc-700">
            <div className="flex items-center gap-2.5">
              <HiCalendar size={18} className="text-[#03089a] shrink-0" />
              <div>
                <span className="text-zinc-400 font-bold block text-[10px] uppercase tracking-wider">Date</span>
                <span className="font-bold text-zinc-900 text-xs">
                  {new Date(event.date).toLocaleDateString('en-US', {
                    weekday: 'short',
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric'
                  })}
                </span>
              </div>
            </div>

            <div className="flex items-center sm:flex-row-reverse sm:text-right gap-2.5 min-w-0 sm:max-w-[55%]">
              <HiLocationMarker size={18} className="text-[#03089a] shrink-0" />
              <div className="min-w-0">
                <span className="text-zinc-400 font-bold block text-[10px] uppercase tracking-wider">Location</span>
                <span className="font-bold text-zinc-900 text-xs break-words sm:truncate block" title={event.location}>
                  {event.location}
                </span>
              </div>
            </div>
          </div>

          {/* Main Card Content */}
          {hasInvitationMedia ? (
            <div className="p-3.5 sm:p-6 lg:p-8 lg:grid lg:grid-cols-12 lg:gap-8 items-start">
              {/* Mobile View: Clean Segmented Tabs */}
              <div className="lg:hidden mb-3.5">
                <div className="flex items-center p-1 bg-zinc-100 rounded-xl border border-zinc-300">
                  <button
                    type="button"
                    onClick={() => setMobileTab('invitation')}
                    className={`flex-1 py-2 text-[11px] sm:text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                      mobileTab === 'invitation'
                        ? 'bg-white text-[#03089a] shadow-xs border border-zinc-200/80'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    <span>Official Invitation</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileTab('rsvp')}
                    className={`flex-1 py-2 text-[11px] sm:text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                      mobileTab === 'rsvp'
                        ? 'bg-white text-[#03089a] shadow-xs border border-zinc-200/80'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    <HiCheckCircle size={14} />
                    <span>RSVP Response</span>
                  </button>
                </div>
              </div>

              {/* Invitation Column (Mounted once cleanly across mobile & desktop) */}
              <div className={`lg:col-span-6 h-full ${mobileTab === 'invitation' ? 'block' : 'hidden lg:block'}`}>
                {renderInvitationMedia()}
                <button
                  type="button"
                  onClick={() => setMobileTab('rsvp')}
                  className="lg:hidden mt-3.5 w-full bg-[#03089a] hover:bg-[#020677] text-white font-bold py-2.5 sm:py-3 px-4 rounded-xl text-xs sm:text-sm transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Proceed to RSVP</span>
                  <span>→</span>
                </button>
              </div>

              {/* RSVP Form Column */}
              <div className={`lg:col-span-6 ${mobileTab === 'rsvp' ? 'block' : 'hidden lg:block'}`}>
                <div className="sm:p-1">
                  <div className="hidden lg:flex mb-4 pb-2 border-b border-zinc-200 items-center justify-between">
                    <h2 className="text-sm font-bold text-zinc-900 uppercase tracking-wide">
                      Confirm Attendance
                    </h2>
                    {isIdentifiedGuest && (
                      <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-100 border border-emerald-300 px-2 py-0.5 rounded-full">
                        Personalized Link
                      </span>
                    )}
                  </div>
                  {renderRSVPContent()}
                </div>
              </div>
            </div>
          ) : (
            /* Single Column Layout (When No Custom Invitation Media) */
            <div className="p-4 sm:p-8">
              {renderRSVPContent()}
            </div>
          )}
        </div>

        {/* Minimal Footer */}
        <div className="text-center text-xs text-zinc-400">
          <span>Powered by </span>
          <Link href="/" className="font-bold text-zinc-600 hover:text-[#03089a]">
            Eventra
          </Link>
          <span> • Digital Event Management</span>
        </div>
      </div>

      {/* Lightbox Modal */}
      {lightboxOpen && event.invitationMedia?.url && (
        <div 
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 backdrop-blur-xs"
          onClick={() => setLightboxOpen(false)}
        >
          <div 
            className="relative max-w-4xl max-h-[92vh] bg-zinc-950 rounded-2xl overflow-hidden shadow-2xl flex flex-col items-center p-2 border border-zinc-800"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full flex items-center justify-between p-2 text-white border-b border-zinc-800 mb-2">
              <span className="text-xs font-bold truncate">{event.eventName} • Official Invitation</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={downloadingMedia}
                  onClick={handleDownloadInvitation}
                  className="inline-flex items-center gap-1 text-xs bg-[#03089a] hover:bg-[#020677] text-white px-3 py-1 rounded-lg transition cursor-pointer disabled:opacity-60"
                >
                  <HiDownload size={14} />
                  <span>{downloadingMedia ? 'Downloading...' : 'Download'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxOpen(false)}
                  className="bg-zinc-800 hover:bg-zinc-700 text-white p-1 rounded-lg transition cursor-pointer"
                  title="Close"
                >
                  <HiX size={18} />
                </button>
              </div>
            </div>
            <img 
              src={resolvedImageUrl} 
              alt={event.eventName} 
              className="max-h-[80vh] w-auto object-contain rounded-lg" 
            />
          </div>
        </div>
      )}
    </div>
  );
}
