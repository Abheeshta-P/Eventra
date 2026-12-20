import express from 'express';
import mongoose from 'mongoose';
import Event from '../models/event.js';
import { MAX_NAME_LENGTH } from '../constants/index.js';
import cloudinary from '../utils/cloudinary.js';

const router = express.Router();

function normalizeIndianPhone(val) {
  if (!val || typeof val !== 'string') return null;
  const trimmed = val.trim();
  if (!trimmed || trimmed === 'undefined' || trimmed === 'null') return null;
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length === 10 && /^[6-9]\d{9}$/.test(digits)) return digits;
  if (digits.length === 12 && /^91[6-9]\d{9}$/.test(digits)) return digits.slice(2);
  return null;
}

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sendInvitationError(req, res, statusCode, message) {
  const acceptsHtml = (req.headers.accept || '').includes('text/html');
  if (acceptsHtml) {
    return res.status(statusCode).type('html').send(`<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Invitation Unavailable • Eventra</title>
  </head>
  <body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;padding:16px;">
    <div style="max-width:420px;width:100%;background:#fff;border:1px solid #e4e4e7;border-radius:16px;padding:28px;text-align:center;box-shadow:0 4px 16px rgba(0,0,0,0.06);">
      <h1 style="margin:0 0 8px 0;font-size:18px;color:#09090b;">Invitation Unavailable</h1>
      <p style="margin:0 0 18px 0;font-size:13px;color:#52525b;line-height:1.5;">${escapeHtml(message)}</p>
      <button onclick="window.close()" style="background:#03089a;color:#fff;border:none;border-radius:10px;padding:10px 18px;font-size:13px;font-weight:600;cursor:pointer;">Close Tab</button>
    </div>
  </body>
</html>`);
  }
  return res.status(statusCode).json({ error: message });
}

async function fetchMediaFromStorage(invitationMedia) {
  const isPdf = invitationMedia.fileType === 'pdf';
  const publicId = invitationMedia.publicId;
  const candidateUrls = [];

  if (publicId) {
    const signedUrl = cloudinary.utils.private_download_url(publicId, '', {
      resource_type: isPdf ? 'raw' : 'image',
      type: 'upload'
    });
    // Use authenticated Cloudinary API download first for PDFs (CDN blocks raw PDFs with 401 by default)
    if (isPdf) {
      candidateUrls.push(signedUrl, invitationMedia.url);
    } else {
      candidateUrls.push(invitationMedia.url, signedUrl);
    }
  } else if (invitationMedia.url) {
    candidateUrls.push(invitationMedia.url);
  }

  let lastStatus = 502;
  let lastDetail = '';

  for (const targetUrl of candidateUrls.filter(Boolean)) {
    try {
      const response = await fetch(targetUrl);
      if (response.ok) {
        return { response };
      }
      lastStatus = response.status;
      lastDetail = response.headers.get('x-cld-error') || response.statusText || '';
    } catch (err) {
      lastDetail = err.message;
    }
  }

  return { response: null, status: lastStatus, detail: lastDetail };
}

// Stream or download public event invitation media inline (prevents browser auto-download on raw Cloudinary PDFs)
router.get('/event/:id/invitation', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendInvitationError(req, res, 404, 'Event not found.');
    }

    const event = await Event.findById(id).select('invitationMedia eventName date');
    if (!event || !event.invitationMedia?.url) {
      return sendInvitationError(req, res, 404, 'No invitation file is attached to this event.');
    }

    const isPdf = event.invitationMedia.fileType === 'pdf';
    const isDownload = req.query.download === '1' || req.query.download === 'true';

    const storageResult = await fetchMediaFromStorage(event.invitationMedia);
    if (!storageResult.response) {
      console.error(
        `Storage retrieval failed for event ${id} (status=${storageResult.status}, detail=${storageResult.detail})`
      );
      if (storageResult.status === 404) {
        return sendInvitationError(
          req,
          res,
          404,
          'Invitation file could not be found in storage. The host may need to re-upload it.'
        );
      }
      return sendInvitationError(
        req,
        res,
        502,
        'Unable to load invitation file from storage right now. Please try again.'
      );
    }

    const upstream = storageResult.response;
    const arrayBuffer = await upstream.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    let contentType = upstream.headers.get('content-type') || '';
    if (isPdf) {
      contentType = 'application/pdf';
    } else if (!contentType || contentType === 'application/octet-stream') {
      const lowerOrig = (event.invitationMedia.originalName || '').toLowerCase();
      if (lowerOrig.endsWith('.jpg') || lowerOrig.endsWith('.jpeg')) contentType = 'image/jpeg';
      else if (lowerOrig.endsWith('.webp')) contentType = 'image/webp';
      else contentType = 'image/png';
    }

    // Determine clean file extension
    let ext = '.png';
    if (isPdf) {
      ext = '.pdf';
    } else if (contentType === 'image/jpeg') {
      ext = '.jpg';
    } else if (contentType === 'image/webp') {
      ext = '.webp';
    } else if (event.invitationMedia.originalName?.includes('.')) {
      const origExt = event.invitationMedia.originalName.slice(event.invitationMedia.originalName.lastIndexOf('.')).toLowerCase();
      if (/^\.[a-z0-9]{2,5}$/.test(origExt)) ext = origExt;
    }

    const cleanEventName = (event.eventName || 'Event')
      .replace(/[\\/:*?"<>|\r\n]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim() || 'Event';
    const cleanDate = (event.date || '').replace(/[\\/:*?"<>|\r\n]+/g, '-').trim();
    const baseName = cleanDate ? `${cleanEventName} - ${cleanDate}` : cleanEventName;
    const downloadFileName = `${baseName}${ext}`;
    const asciiFallback = downloadFileName.replace(/[^\x20-\x7E]+/g, '_');

    res.setHeader('Content-Type', contentType);
    res.setHeader(
      'Content-Disposition',
      `${isDownload ? 'attachment' : 'inline'}; filename="${asciiFallback}"; filename*=UTF-8''${encodeURIComponent(downloadFileName)}`
    );
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=3600');

    return res.status(200).send(buffer);
  } catch (error) {
    console.error('Error streaming invitation media:', error);
    return sendInvitationError(req, res, 500, 'Unexpected error while loading invitation file.');
  }
});

// Get public event details for the RSVP page
router.get('/event/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { guestId, email } = req.query;
    const event = await Event.findById(id).populate('creator', 'name email');

    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    const validGuestId = guestId && guestId !== 'undefined' && guestId !== 'null' ? guestId.toString() : null;
    const validEmail = email && email !== 'undefined' && email !== 'null' ? email.trim().toLowerCase() : null;

    let guest = null;
    if (validGuestId || validEmail) {
      const match = event.participants?.find(p => 
        (validGuestId && ((p.id && p.id.toString() === validGuestId) || (p._id && p._id.toString() === validGuestId))) ||
        (validEmail && p.email && p.email.trim().toLowerCase() === validEmail)
      );
      if (match) {
        guest = {
          id: match.id || match._id,
          name: match.name,
          email: match.email || '',
          phone: match.phone || '',
          rsvpStatus: match.rsvpStatus || 'pending',
          headcount: match.headcount || 1,
          dietary: match.dietary || 'None',
          note: match.note || ''
        };
      }
    }

    res.status(200).json({
      event: {
        _id: event._id,
        eventName: event.eventName,
        eventType: event.eventType,
        date: event.date,
        location: event.location,
        creatorName: event.creator?.name || 'The Host',
        completed: event.completed,
        rsvpLocked: Boolean(event.rsvpLocked),
        invitationMedia: event.invitationMedia || null
      },
      guest
    });
  } catch (error) {
    console.error('Error fetching public event details:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Submit a guest RSVP
router.post('/event/:id/rsvp', async (req, res) => {
  try {
    const { id } = req.params;
    const { guestId, name, phone, email, rsvpStatus, headcount, dietary, note } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Name is required to RSVP' });
    }

    const event = await Event.findById(id);
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    const todayStr = new Date().toISOString().split('T')[0];
    if (event.completed || (event.date && event.date < todayStr)) {
      return res.status(403).json({ error: 'RSVPs are closed because this event has concluded.' });
    }

    if (event.rsvpLocked) {
      return res.status(403).json({ error: 'RSVPs are currently locked by the host.' });
    }

    const validGuestId = guestId && guestId !== 'undefined' && guestId !== 'null' ? guestId.toString() : null;
    const validEmail = email && email !== 'undefined' && email !== 'null' ? email.trim().toLowerCase() : null;
    const rawPhone = phone && phone !== 'undefined' && phone !== 'null' ? phone.toString().trim() : '';
    const validPhone = rawPhone ? normalizeIndianPhone(rawPhone) : null;

    // Only update an existing participant when matched by verified identifiers: guestId -> email -> phone (never plain name alone)
    let participantIndex = -1;
    let matchedByGuestId = false;
    if (validGuestId) {
      participantIndex = event.participants.findIndex(
        p => (p.id && p.id.toString() === validGuestId) ||
             (p._id && p._id.toString() === validGuestId)
      );
      if (participantIndex !== -1) {
        matchedByGuestId = true;
      }
    }

    const matchesExistingOrganizerPhone =
      matchedByGuestId &&
      rawPhone &&
      event.participants[participantIndex]?.phone &&
      event.participants[participantIndex].phone.trim() === rawPhone;

    if (rawPhone && !validPhone && !matchesExistingOrganizerPhone) {
      return res.status(400).json({
        error: 'Please enter a valid 10-digit Indian phone number (starting with 6–9).'
      });
    }

    if (participantIndex === -1 && validEmail) {
      participantIndex = event.participants.findIndex(
        p => p.email && p.email.trim().toLowerCase() === validEmail
      );
    }
    if (participantIndex === -1 && validPhone) {
      participantIndex = event.participants.findIndex(
        p => p.phone && normalizeIndianPhone(p.phone) === validPhone
      );
    }

    const statusValue = rsvpStatus === 'declined' ? 'declined' : 'attending';
    const numGuests = statusValue === 'declined' ? 0 : (parseInt(headcount, 10) || 1);
    const cleanNote = note !== undefined && note !== null ? note.toString().trim().slice(0, 250) : '';

    if (participantIndex !== -1) {
      // Update existing participant
      const existing = event.participants[participantIndex];
      existing.rsvpStatus = statusValue;
      existing.completed = statusValue === 'attending';
      existing.headcount = numGuests;
      if (dietary) existing.dietary = dietary;
      if (note !== undefined) existing.note = cleanNote;
      if (matchedByGuestId) {
        if (!existing.inviteSent && name.trim()) existing.name = name.trim().slice(0, MAX_NAME_LENGTH);
        if (validEmail !== null) existing.email = validEmail;
        if (validPhone !== null) existing.phone = validPhone;
      } else {
        if (validEmail && !existing.email) existing.email = validEmail;
        if (validPhone && !existing.phone) existing.phone = validPhone;
      }
    } else {
      // Add as new participant to the event invitees list
      event.participants.push({
        id: Date.now().toString(),
        sno: event.participants.length + 1,
        name: name.trim().slice(0, MAX_NAME_LENGTH),
        phone: validPhone || '',
        email: validEmail || '',
        completed: statusValue === 'attending',
        rsvpStatus: statusValue,
        headcount: numGuests,
        dietary: dietary || 'None',
        note: cleanNote,
        inviteSent: false
      });
    }

    await event.save();

    const savedParticipant = participantIndex !== -1
      ? event.participants[participantIndex]
      : event.participants[event.participants.length - 1];

    res.status(200).json({
      message: 'RSVP submitted successfully!',
      guestId: (savedParticipant.id || savedParticipant._id).toString(),
      rsvpStatus: statusValue,
      headcount: numGuests,
      isNewGuest: participantIndex === -1
    });
  } catch (error) {
    console.error('Error submitting RSVP:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
