"use client";
import { useState, useEffect, useRef } from 'react';
import Swal from 'sweetalert2';
import React from 'react';
import { Container, ParticipantList, Button, TodoList, Loading } from '..';
import { useDispatch, useSelector } from 'react-redux';
import { resetEventDetails } from '@/store/features/eventDetailsSlice';
import { resetTodo } from '@/store/features/todoSlice';
import { canvaLink } from '@/constants';
import { useRouter } from 'next/navigation';
import { eventCreatorService } from '@/utils';
import { url } from '@/conf';
import { setEvents } from '@/store/features/eventsSlice';
import { resetParticipants } from '@/store/features/participantSlice';
import { 
  HiChevronLeft, 
  HiChevronRight, 
  HiExternalLink, 
  HiCalendar, 
  HiLocationMarker,
  HiUpload,
  HiDocumentText,
  HiTrash,
  HiEye,
  HiDownload,
  HiX,
  HiLockClosed
} from 'react-icons/hi';

function DetailedEventDisplayer({ event, isCreating = false, servicesAPI, isDisabled = false }) {
  const router = useRouter();
  const dispatch = useDispatch();

  const [hasChanges, setHasChanges] = useState(false);
  const [servicesList, setServicesList] = useState(servicesAPI || []);
  const participants = useSelector(state => state.participantsList.participantList);
  const todos = useSelector((state) => state.todoList.todos);
  const { userData } = useSelector((state) => state.auth);
  const [sending, setSending] = useState(false);
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState('');

  const today = new Date().toISOString().split('T')[0];
  const isCompleted = isDisabled || Boolean(event?.completed) || Boolean(event?.date && today > event.date);

  const [invitationMedia, setInvitationMedia] = useState(event?.invitationMedia || null);
  const [uploadingInvitation, setUploadingInvitation] = useState(false);
  const [deletingInvitation, setDeletingInvitation] = useState(false);
  const [downloadingInvitation, setDownloadingInvitation] = useState(false);
  const [isDraggingInvitation, setIsDraggingInvitation] = useState(false);
  const [previewModalOpen, setPreviewModalOpen] = useState(false);
  const [rsvpLocked, setRsvpLocked] = useState(Boolean(event?.rsvpLocked));
  const [togglingRsvpLock, setTogglingRsvpLock] = useState(false);
  const invitationFileInputRef = useRef(null);

  useEffect(() => {
    if (event?.invitationMedia) {
      setInvitationMedia(event.invitationMedia);
    }
  }, [event?.invitationMedia]);

  useEffect(() => {
    setRsvpLocked(Boolean(event?.rsvpLocked));
  }, [event?.rsvpLocked]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setOrigin(window.location.origin);
    }
  }, []);

  const rsvpUrl = event?._id ? `${origin}/rsvp/${event._id}` : '';

  // Calculate RSVP metrics
  const totalOnList = participants?.length || 0;
  const sentInvitesCount = (participants || []).filter(p => p.inviteSent).length;
  const attendingGuests = (participants || []).filter(p => p.rsvpStatus === 'attending' || p.completed);
  const totalHeadcount = attendingGuests.reduce((acc, p) => acc + (p.headcount || 1), 0);
  const declinedCount = (participants || []).filter(p => p.rsvpStatus === 'declined').length;
  const pendingCount = (participants || []).filter(p => !p.rsvpStatus || p.rsvpStatus === 'pending').length;

  const handleCopyLink = () => {
    if (!rsvpUrl) return;
    navigator.clipboard.writeText(rsvpUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  const handleWhatsAppShare = () => {
    if (!rsvpUrl) return;
    const msg = `You are invited to ${event.eventName}! Please view event details and RSVP here: ${rsvpUrl}`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`, '_blank');
  };

  const handleToggleRsvpLock = async () => {
    if (!event?._id || isCompleted || togglingRsvpLock) return;
    const nextLocked = !rsvpLocked;
    setTogglingRsvpLock(true);
    try {
      const res = await eventCreatorService.toggleRsvpLock(event._id, nextLocked);
      setRsvpLocked(Boolean(res?.rsvpLocked));
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: res?.rsvpLocked ? 'RSVPs locked' : 'RSVPs unlocked',
        showConfirmButton: false,
        timer: 1800,
      });
    } catch (err) {
      Swal.fire('Error', err.message || 'Could not update RSVP lock status.', 'error');
    } finally {
      setTogglingRsvpLock(false);
    }
  };

  const servicesScrollRef = useRef(null);

  const handleScrollServicesLeft = () => {
    servicesScrollRef.current?.scrollBy({ left: -220, behavior: 'smooth' });
  };

  const handleScrollServicesRight = () => {
    servicesScrollRef.current?.scrollBy({ left: 220, behavior: 'smooth' });
  };

  const handleServicesWheel = (e) => {
    if (servicesScrollRef.current && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      servicesScrollRef.current.scrollLeft += e.deltaY;
    }
  };

  const handleServiceClick = (service) => {
    const eventTypeParam = event?.eventType || 'general';
    const categoryParam = service?.category || 'all';
    const serviceIdentifier = service._id || encodeURIComponent(service.email);
    router.push(`/dashboard/event-creator/event-types/${eventTypeParam}/categories/${categoryParam}/services/${serviceIdentifier}`);
  };

  React.useEffect(() => {
    setServicesList(servicesAPI || []);
  }, [servicesAPI]);

  const designInCanva = () => {
    if (canvaLink[event.eventType]) {
      window.open(canvaLink[event.eventType], '_blank');
    } else {
      Swal.fire('Error', 'Canva link for this event type does not exist.', 'error');
    }
  };

  const processInvitationFile = async (file) => {
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      Swal.fire('File Too Large', 'Please select a file smaller than 10MB.', 'warning');
      if (invitationFileInputRef.current) invitationFileInputRef.current.value = '';
      return;
    }

    const validMimes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg', 'application/pdf'];
    if (!validMimes.includes((file.type || '').toLowerCase())) {
      Swal.fire('Unsupported Format', 'Please upload a JPG, PNG, WEBP image or a PDF document.', 'warning');
      if (invitationFileInputRef.current) invitationFileInputRef.current.value = '';
      return;
    }

    if (isCreating || !event?._id) {
      Swal.fire('Submit Event First', 'Please submit and create the event before uploading your custom invitation design.', 'info');
      if (invitationFileInputRef.current) invitationFileInputRef.current.value = '';
      return;
    }

    setUploadingInvitation(true);
    try {
      const res = await eventCreatorService.uploadInvitationMedia(event._id, file);
      if (res?.invitationMedia) {
        setInvitationMedia(res.invitationMedia);
        Swal.fire({
          icon: 'success',
          title: 'Invitation Uploaded!',
          text: 'Your custom invitation design is now live on your public RSVP page.',
          timer: 2200,
          showConfirmButton: false,
        });
      }
    } catch (err) {
      console.error('Failed to upload invitation file:', err);
      Swal.fire('Upload Failed', err.message || 'Could not upload invitation file.', 'error');
    } finally {
      setUploadingInvitation(false);
      if (invitationFileInputRef.current) {
        invitationFileInputRef.current.value = '';
      }
    }
  };

  const handleInvitationFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      processInvitationFile(file);
    }
  };

  const handleInvitationDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingInvitation(false);
    if (isCompleted || isCreating || uploadingInvitation || deletingInvitation) return;
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      processInvitationFile(file);
    }
  };

  const handleDeleteInvitation = async () => {
    if (!event?._id) return;
    const result = await Swal.fire({
      title: 'Remove Invitation Design?',
      text: 'This will remove the uploaded flyer or PDF from your RSVP page.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#71717a',
      confirmButtonText: 'Yes, Remove',
    });

    if (result.isConfirmed) {
      setDeletingInvitation(true);
      try {
        await eventCreatorService.deleteInvitationMedia(event._id);
        setInvitationMedia(null);
        Swal.fire({
          icon: 'success',
          title: 'Removed',
          text: 'Invitation design removed.',
          timer: 1800,
          showConfirmButton: false,
        });
      } catch (err) {
        console.error('Failed to delete invitation:', err);
        Swal.fire('Error', 'Failed to remove invitation.', 'error');
      } finally {
        setDeletingInvitation(false);
      }
    }
  };

  const handleConfirm = async () => {
    Swal.fire({
      title: 'Submit Event Creation',
      text: "Service providers will be notified and you'll receive their details.",
      icon: 'info',
      showCancelButton: true,
      confirmButtonColor: '#03089a',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Yes, Submit',
      cancelButtonText: 'Cancel',
    }).then(async (result) => {
      if (result.isConfirmed) {
        setSending(true);
        try {
          const response = await eventCreatorService.createEvent({
            eventName: event.eventName,
            location: event.location,
            date: event.date,
            eventType: event.eventType,
            services: servicesAPI,
            participants,
            todos,
            creatorEmail: userData?.email,
          });
          if (response) {
            dispatch(setEvents(response.userEvents));
            Swal.fire('Event Created!', 'Event and notifications successfully processed.', 'success');
            router.replace('/dashboard/event-creator');
            dispatch(resetEventDetails());
            dispatch(resetTodo());
            dispatch(resetParticipants());
          }
        } catch (error) {
          console.error("Error creating event :: detailed event Display :: frontend", error);
          Swal.fire('Error', 'Event creation failed.', 'error');
        } finally {
          setSending(false);
        }
      }
    });
  };

  
const handleSave = async () => {
    setSending(true);
    try {
      const response = await eventCreatorService.updateEventDetails(event._id, {
        participants,
        todos,
      });
      if (response) {
        Swal.fire('Success', 'Changes saved successfully.', 'success');
        setHasChanges(false); 
      } 
      else if( response.status === 401 || response.status === 403){
        router.replace('/login')
      }
      else {
        throw new Error('Failed to save changes');
      }
    } catch (error) {
      console.error("Error updating todo participants details :: detailed event Display :: frontend", error);
      Swal.fire('Error', 'Failed to save changes. Please try again.', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <Container className="mb-5">
      <div className="flex flex-col px-3 md:px-8 w-full justify-center items-center gap-6">
        {/* Unified Event Header Card */}
        <div className="flex flex-col lg:flex-row items-stretch justify-between w-full bg-zinc-200 p-5 rounded-2xl border border-zinc-300/80 shadow-xs gap-5">
          {/* Left: Event Details (Minimal & Compact) */}
          <div className="flex flex-col justify-between w-full lg:w-[32%] shrink-0 gap-3">
            <div>
              <div className="flex items-center gap-2 mb-0.5">
                <p className="text-xs uppercase tracking-wider font-semibold text-zinc-500">
                  {event.eventType}
                </p>
                {isCompleted && (
                  <span className="text-[10px] font-bold uppercase tracking-wider bg-zinc-300 text-zinc-800 border border-zinc-400 px-2 py-0.2 rounded-full cursor-default">
                    Completed (Read-Only)
                  </span>
                )}
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-950 tracking-tight leading-snug break-words [overflow-wrap:anywhere]">
                {event.eventName}
              </h1>
              <div className="flex flex-col gap-1.5 text-xs text-zinc-600 pt-2 border-t border-zinc-300/60 mt-1">
                <div className="flex items-center gap-1.5 text-zinc-900">
                  <HiCalendar size={14} className="text-[#03089a] shrink-0" />
                  <span className="font-semibold">{event.date}</span>
                </div>
                <div className="flex items-center gap-1.5 text-zinc-600 min-w-0">
                  <HiLocationMarker
                    size={14}
                    className="text-[#03089a] shrink-0"
                  />
                  <span className="truncate block" title={event.location}>
                    {event.location}
                  </span>
                </div>
              </div>
            </div>
            {/* RSVP Attendance Metric Badges (Only shown after event creation) */}
            {!isCreating && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2.5 border-t border-zinc-200">
                <div className="bg-zinc-100/90 border border-zinc-300 rounded-lg p-2 text-center">
                  <span className="text-[9px] font-semibold text-zinc-500 uppercase tracking-wide block">
                    Guest List
                  </span>
                  <span className="text-sm font-bold text-zinc-900 block">
                    {totalOnList}
                  </span>
                  {sentInvitesCount > 0 ? (
                    <span className="text-[9px] text-emerald-700 font-semibold block">
                      {sentInvitesCount} invited
                    </span>
                  ) : (
                    <span className="text-[9px] text-zinc-400 block">
                      0 invited
                    </span>
                  )}
                </div>
                <div className="bg-zinc-100/90 border border-zinc-300 rounded-lg p-2 text-center">
                  <span className="text-[9px] font-semibold text-emerald-800 uppercase tracking-wide block">
                    Attending
                  </span>
                  <span className="text-sm font-bold text-emerald-700">
                    {totalHeadcount} ({attendingGuests.length})
                  </span>
                </div>
                <div className="bg-zinc-100/90 border border-zinc-300 rounded-lg p-2 text-center">
                  <span className="text-[9px] font-semibold text-red-800 uppercase tracking-wide block">
                    Declined
                  </span>
                  <span className="text-sm font-bold text-red-700">
                    {declinedCount}
                  </span>
                </div>
                <div className="bg-zinc-100/90 border border-zinc-300 rounded-lg p-2 text-center">
                  <span className="text-[9px] font-semibold text-amber-800 uppercase tracking-wide block">
                    Pending
                  </span>
                  <span className="text-sm font-bold text-amber-700">
                    {pendingCount}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Right: Booked Services Compact Horizontal Scroller */}
          <div className="flex-1 w-full bg-zinc-100 border border-zinc-300 rounded-xl p-3.5 shadow-none flex flex-col justify-between gap-2 overflow-hidden">
            <div className="flex items-center justify-between gap-2 border-b border-zinc-200 pb-2">
              <div className="flex items-center gap-2">
                <h2 className="text-xs font-bold text-zinc-900 uppercase tracking-wide">
                  Booked Services
                </h2>
                <span className="text-[10px] font-semibold text-zinc-600 bg-zinc-200 px-1 py-0.5 rounded-full border border-zinc-300">
                  {servicesList.length}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {servicesList.length > 0 && (
                  <span className="text-xs font-bold text-emerald-800">
                    Total: ₹
                    {servicesList.reduce(
                      (acc, s) => acc + (Number(s.cost) || 0),
                      0,
                    )}
                  </span>
                )}
                {servicesList.length > 1 && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={handleScrollServicesLeft}
                      className="p-1 rounded-md bg-zinc-200 hover:bg-zinc-300 text-zinc-700 transition"
                      title="Scroll Left"
                    >
                      <HiChevronLeft size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={handleScrollServicesRight}
                      className="p-1 rounded-md bg-zinc-200 hover:bg-zinc-300 text-zinc-700 transition"
                      title="Scroll Right"
                    >
                      <HiChevronRight size={14} />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {servicesList.length > 0 ? (
              <div
                ref={servicesScrollRef}
                onWheel={handleServicesWheel}
                className="flex items-stretch gap-2.5 overflow-x-auto pb-1.5 pt-0.5 scrollbar-thin select-none"
              >
                {servicesList.map((service, idx) => {
                  const statusConfig = service?.status
                    ? {
                        pending: {
                          bg: "bg-zinc-200",
                          text: "text-zinc-700",
                          border: "border-zinc-300",
                          label: "Requested",
                        },
                        confirmed: {
                          bg: "bg-green-100",
                          text: "text-green-800",
                          border: "border-green-300",
                          label: "Booked",
                        },
                        completion_requested: {
                          bg: "bg-amber-100",
                          text: "text-amber-800",
                          border: "border-amber-300",
                          label: "Unsettled",
                        },
                        declined: {
                          bg: "bg-red-100",
                          text: "text-red-800",
                          border: "border-red-300",
                          label: "Declined",
                        },
                        completed: {
                          bg: "bg-zinc-200",
                          text: "text-zinc-700",
                          border: "border-zinc-300",
                          label: "Settled",
                        },
                      }[service.status]
                    : null;

                  return (
                    <div
                      key={service._id || service.email || idx}
                      onClick={() => handleServiceClick(service)}
                      role="button"
                      tabIndex={0}
                      title={`Click to view full details for ${service.name}`}
                      className="min-w-[180px] max-w-[220px] bg-zinc-50 hover:bg-white border border-zinc-300 hover:border-[#03089a] rounded-lg p-2.5 flex flex-col justify-between gap-1.5 shrink-0 transition-all cursor-pointer shadow-2xs group"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 truncate">
                            {service.category || "Service"}
                          </span>
                          {statusConfig && (
                            <span
                              className={`text-[9px] px-1.5 py-0.2 rounded-full font-semibold border ${statusConfig.bg} ${statusConfig.text} ${statusConfig.border} shrink-0`}
                            >
                              {statusConfig.label}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center justify-between gap-1">
                          <h3 className="font-bold text-xs text-zinc-900 group-hover:text-[#03089a] truncate transition-colors">
                            {service.name}
                          </h3>
                          <HiExternalLink
                            size={12}
                            className="text-zinc-400 group-hover:text-[#03089a] shrink-0 transition-colors"
                          />
                        </div>
                      </div>

                      <div className="pt-1.5 border-t border-zinc-200/80 flex items-center justify-between gap-1 text-[11px]">
                        <span className="font-bold text-emerald-800">
                          ₹{service.cost}
                        </span>
                        {service.phone && (
                          <span className="text-[10px] text-zinc-500 truncate font-mono">
                            {service.phone}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-5 text-xs text-zinc-500">
                No services selected for this event yet.
              </div>
            )}
          </div>
        </div>

        {/* Guest Invites & RSVPs Section */}
        <div className="w-full flex flex-col items-center">
          {isCreating || !event?._id ? (
            /* Combined Pre-Creation Feature Summary Banner */
            <div className="w-full max-w-3xl bg-zinc-100 border border-zinc-300 rounded-2xl p-4 mb-3 flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xs font-bold text-zinc-900 uppercase tracking-wide">
                    Digital Invitation &amp; Guest RSVP
                  </h2>
                  <span className="text-[10px] font-semibold text-zinc-600 bg-zinc-200 border border-zinc-300 px-2 py-0.2 rounded-full">
                    Enabled after event creation
                  </span>
                </div>
                <p className="text-[11px] text-zinc-500 mt-1 leading-relaxed">
                  Once submitted, upload your customized invitation card or
                  flyer (PNG, JPG, WEBP, or PDF) and share your guest RSVP link
                  to collect real-time attendance, headcounts &amp; dietary
                  preferences.
                </p>
              </div>

              <button
                type="button"
                onClick={designInCanva}
                className="inline-flex items-center justify-center text-xs font-semibold text-zinc-800 bg-zinc-200/80 hover:bg-zinc-200 border border-zinc-300 p-1.5 md:px-3 md:py-1.5 rounded-lg transition cursor-pointer shrink-0"
                title="Design in Canva"
                aria-label="Design in Canva"
              >
                <img src="/canva.png" alt="Canva" className="w-4 h-4 md:mr-2" />
                <span className="hidden md:inline">Design in Canva</span>
              </button>
            </div>
          ) : (
            <>
              {/* Digital Invitation Card & Poster Card */}
              <div className="w-full max-w-3xl bg-zinc-100 border border-zinc-300 rounded-2xl p-4 mb-3 shadow-xs">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xs font-bold text-zinc-900 uppercase tracking-wide">
                        Digital Invitation &amp; Poster
                      </h2>
                      {invitationMedia?.url && (
                        <span className="text-[10px] font-semibold text-emerald-800 bg-emerald-100 border border-emerald-300 px-2 py-0.2 rounded-full flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 inline-block"></span>
                          Live
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-zinc-500 mt-0.5">
                      Upload your customized invitation card or flyer (PNG, JPG,
                      WEBP, or PDF). It will be showcased to guests on their
                      RSVP page.
                    </p>
                  </div>

                  {/* Single Canva action button (logo on small screens, text on md+) */}
                  <div className="shrink-0">
                    {!isCompleted && (
                      <>
                        <button
                          type="button"
                          onClick={designInCanva}
                          className="inline-flex items-center justify-center text-xs font-semibold text-zinc-800 bg-zinc-200/80 hover:bg-zinc-200 border border-zinc-300 p-1.5 md:px-3 md:py-1.5 rounded-lg transition cursor-pointer"
                          title="Design in Canva"
                          aria-label="Design in Canva"
                        >
                          <img
                            src="/canva.png"
                            alt="Canva"
                            className="w-4 h-4 md:mr-2"
                          />
                          <span className="hidden md:inline">
                            Design in Canva
                          </span>
                        </button>
                        <input
                          type="file"
                          ref={invitationFileInputRef}
                          onChange={handleInvitationFileSelect}
                          accept="image/png,image/jpeg,image/webp,image/jpg,application/pdf"
                          className="hidden"
                        />
                      </>
                    )}
                  </div>
                </div>

                {/* Invitation Media State Display */}
                {invitationMedia?.url ? (
                  <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      {invitationMedia.fileType === "pdf" ? (
                        <div className="w-16 h-16 rounded-lg bg-red-50 border border-red-200 text-red-700 flex flex-col items-center justify-center shrink-0">
                          <HiDocumentText size={24} />
                          <span className="text-[9px] font-bold uppercase tracking-wider mt-0.5">
                            PDF
                          </span>
                        </div>
                      ) : (
                        <div
                          onClick={() => setPreviewModalOpen(true)}
                          className="relative w-16 h-16 rounded-lg overflow-hidden border border-zinc-300 bg-zinc-200 shrink-0 cursor-pointer group"
                          title="Click to view full image"
                        >
                          <img
                            src={invitationMedia.url}
                            alt="Invitation Preview"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          />
                          <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity">
                            <HiEye size={16} />
                          </div>
                        </div>
                      )}

                      <div className="min-w-0">
                        <p
                          className="font-bold text-xs text-zinc-900 truncate"
                          title={
                            invitationMedia.originalName || "Custom Invitation"
                          }
                        >
                          {invitationMedia.originalName || "Custom Invitation"}
                        </p>
                        <div className="flex items-center gap-2 text-[10px] text-zinc-500 mt-0.5">
                          <span className="uppercase font-semibold">
                            {invitationMedia.fileType || "Media"}
                          </span>
                          {invitationMedia.size > 0 && (
                            <span>
                              •{" "}
                              {(invitationMedia.size / (1024 * 1024)).toFixed(
                                2,
                              )}{" "}
                              MB
                            </span>
                          )}
                          {invitationMedia.uploadedAt && (
                            <span>
                              • Uploaded{" "}
                              {new Date(
                                invitationMedia.uploadedAt,
                              ).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-zinc-600 mt-1">
                          Displayed on the guest RSVP landing page with
                          interactive viewing and download.
                        </p>
                      </div>
                    </div>

                    {/* Media Actions */}
                    <div className="flex flex-wrap items-center gap-1 w-full sm:w-auto justify-end shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-zinc-200">
                      {!isCompleted && (
                        <button
                          type="button"
                          disabled={uploadingInvitation || deletingInvitation}
                          onClick={() =>
                            invitationFileInputRef.current?.click()
                          }
                          className={`p-1.5 rounded-lg text-zinc-500 hover:text-[#03089a] hover:bg-zinc-200/70 border border-transparent hover:border-zinc-300 transition cursor-pointer disabled:opacity-50 ${
                            uploadingInvitation ? "animate-pulse" : ""
                          }`}
                          title={
                            uploadingInvitation
                              ? "Replacing invitation..."
                              : "Replace invitation file"
                          }
                          aria-label="Replace invitation file"
                        >
                          <HiUpload size={16} />
                        </button>
                      )}

                      {invitationMedia.fileType === "image" ? (
                        <button
                          type="button"
                          onClick={() => setPreviewModalOpen(true)}
                          className="p-1.5 rounded-lg text-zinc-500 hover:text-[#03089a] hover:bg-zinc-200/70 border border-transparent hover:border-zinc-300 transition cursor-pointer"
                          title="Preview invitation"
                          aria-label="Preview invitation"
                        >
                          <HiEye size={16} />
                        </button>
                      ) : (
                        <a
                          href={`${url}/api/public/event/${event._id}/invitation`}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 rounded-lg text-zinc-500 hover:text-[#03089a] hover:bg-zinc-200/70 border border-transparent hover:border-zinc-300 transition cursor-pointer"
                          title="Open PDF in new tab"
                          aria-label="Open PDF in new tab"
                        >
                          <HiExternalLink size={16} />
                        </a>
                      )}

                      <button
                        type="button"
                        disabled={downloadingInvitation}
                        onClick={async () => {
                          setDownloadingInvitation(true);
                          try {
                            await eventCreatorService.downloadInvitationFile(
                              `${url}/api/public/event/${event._id}/invitation?download=1`,
                              `${event.eventName || "Invitation"}${event.date ? ` - ${event.date}` : ""}`,
                            );
                          } catch (err) {
                            Swal.fire(
                              "Download Failed",
                              err.message ||
                                "Unable to retrieve invitation file from storage.",
                              "error",
                            );
                          } finally {
                            setDownloadingInvitation(false);
                          }
                        }}
                        className="p-1.5 rounded-lg text-zinc-500 hover:text-[#03089a] hover:bg-zinc-200/70 border border-transparent hover:border-zinc-300 transition cursor-pointer disabled:opacity-50"
                        title={
                          downloadingInvitation
                            ? "Downloading..."
                            : "Download file"
                        }
                        aria-label="Download file"
                      >
                        <HiDownload size={16} />
                      </button>

                      {!isCompleted && (
                        <button
                          type="button"
                          disabled={uploadingInvitation || deletingInvitation}
                          onClick={handleDeleteInvitation}
                          className="p-1.5 rounded-lg text-zinc-500 hover:text-red-700 hover:bg-red-50 border border-transparent hover:border-red-200 transition cursor-pointer disabled:opacity-50"
                          title={
                            deletingInvitation
                              ? "Removing..."
                              : "Remove invitation"
                          }
                          aria-label="Remove invitation"
                        >
                          <HiTrash size={16} />
                        </button>
                      )}
                    </div>
                  </div>
                ) : isCompleted ? (
                  <div className="border border-zinc-200 rounded-xl p-4 text-center bg-zinc-50 text-xs text-zinc-500">
                    No invitation design was uploaded for this completed event.
                  </div>
                ) : (
                  /* Dropzone / Upload Placeholder (Click or Drag & Drop) */
                  <div
                    onClick={() =>
                      !uploadingInvitation &&
                      invitationFileInputRef.current?.click()
                    }
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (!uploadingInvitation) setIsDraggingInvitation(true);
                    }}
                    onDragLeave={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setIsDraggingInvitation(false);
                    }}
                    onDrop={handleInvitationDrop}
                    className={`border-2 border-dashed rounded-xl p-5 text-center transition-all ${
                      isDraggingInvitation
                        ? "border-[#03089a] bg-[#03089a]/5"
                        : "border-zinc-300 bg-zinc-50 hover:border-[#03089a] hover:bg-zinc-200/40"
                    } ${uploadingInvitation ? "opacity-60 cursor-wait" : "cursor-pointer"}`}
                  >
                    <div className="flex flex-col items-center justify-center gap-1.5 pointer-events-none">
                      <div className="w-10 h-10 rounded-full bg-zinc-200 text-[#03089a] flex items-center justify-center">
                        <HiUpload size={20} />
                      </div>
                      <p className="text-xs font-bold text-zinc-900">
                        {uploadingInvitation
                          ? "Uploading invitation..."
                          : isDraggingInvitation
                            ? "Drop your invitation file here"
                            : "Click or drag & drop your invitation flyer or document"}
                      </p>
                      <p className="text-[11px] text-zinc-500">
                        Supports PNG, JPG, WEBP, or PDF files up to 10MB
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Guest Invitation Link Card */}
              <div className="w-full max-w-3xl bg-zinc-100 border border-zinc-300 rounded-xl p-3.5 mb-3 flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xs font-bold text-zinc-900 uppercase tracking-wide">
                      Guest Invitation Link
                    </h2>
                    {!isCompleted && rsvpLocked && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-900 bg-amber-100 border border-amber-300 px-2 py-0.2 rounded-full">
                        <HiLockClosed size={10} />
                        <span>RSVPs Locked</span>
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-zinc-500 mt-0.5">
                    {rsvpLocked && !isCompleted
                      ? "RSVPs are locked. Guests can still view the invitation, but new submissions and edits are disabled."
                      : "Share this link with invitees to collect real-time attendance, headcounts & dietary preferences."}
                  </p>
                </div>

                {/* Actions - Clean text-only buttons that wrap cleanly on smaller screens */}
                <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto md:justify-end">
                  {isCompleted ? (
                    <span className="text-xs font-semibold text-zinc-500 bg-zinc-200 border border-zinc-300 px-3 py-1.5 rounded-lg cursor-not-allowed select-none">
                      RSVP Closed
                    </span>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={togglingRsvpLock}
                        onClick={handleToggleRsvpLock}
                        className={`font-semibold text-xs px-2.5 py-1.5 rounded-lg border transition cursor-pointer disabled:opacity-50 ${
                          rsvpLocked
                            ? "bg-amber-100 hover:bg-amber-200 text-amber-900 border-amber-300"
                            : "bg-zinc-200/80 hover:bg-zinc-200 text-zinc-800 border-zinc-300"
                        }`}
                        title={
                          rsvpLocked
                            ? "Allow guests to submit or edit RSVPs again"
                            : "Lock RSVPs once catering/headcount is finalized"
                        }
                      >
                        {rsvpLocked ? "Unlock RSVPs" : "Lock RSVPs"}
                      </button>
                      <button
                        type="button"
                        onClick={handleCopyLink}
                        className="text-center bg-[#03089a] hover:bg-[#020677] text-zinc-100 font-semibold text-xs px-3 py-1.5 rounded-lg transition cursor-pointer"
                      >
                        {copied ? "Copied" : "Copy Link"}
                      </button>
                      <button
                        type="button"
                        onClick={handleWhatsAppShare}
                        className="text-center bg-green-700 hover:bg-green-800 text-zinc-100 font-semibold text-xs px-3 py-1.5 rounded-lg transition cursor-pointer"
                      >
                        WhatsApp
                      </button>
                    </>
                  )}
                  <a
                    href={`/rsvp/${event._id}?preview=true`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-center text-xs text-zinc-700 hover:text-zinc-950 font-semibold px-2.5 py-1.5 rounded-lg border border-zinc-300 hover:bg-zinc-200/80 transition cursor-pointer"
                    title="Preview RSVP page (submissions disabled)"
                  >
                    Preview
                  </a>
                </div>
              </div>
            </>
          )}

          <ParticipantList
            eventId={isCreating ? null : event?._id}
            isCreating={isCreating}
            setHasChanges={setHasChanges}
            isDisabled={isCompleted}
          />
        </div>

        {/* Checklist & Todo List Section */}
        <div className="w-full flex flex-col items-center">
          <div className="flex items-center justify-between w-full max-w-3xl mb-3">
            <h2 className="text-xl sm:text-2xl font-bold text-zinc-900 tracking-tight">
              Checklist & Tasks
            </h2>
            <span className="text-xs font-semibold text-zinc-600 bg-zinc-200 px-2.5 py-1 rounded-full border border-zinc-300">
              {todos?.length || 0} Items
            </span>
          </div>
          <TodoList setHasChanges={setHasChanges} isDisabled={isCompleted} />
        </div>

        {isCreating ? (
          <>
            <Button
              className="font-bold md:px-12 md:py-2 disabled:opacity-60"
              onClick={handleConfirm}
              disabled={sending}
            >
              {sending ? "Creating Event..." : "Submit"}
            </Button>
          </>
        ) : (
          hasChanges &&
          !isCompleted && (
            <Button
              className="font-bold md:px-12 md:py-2 disabled:opacity-60"
              onClick={handleSave}
              disabled={sending}
            >
              {sending ? "Saving..." : "Save"}
            </Button>
          )
        )}
      </div>

      {/* Lightbox Preview Modal */}
      {previewModalOpen && invitationMedia?.url && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-xs"
          onClick={() => setPreviewModalOpen(false)}
        >
          <div
            className="relative max-w-3xl max-h-[90vh] bg-zinc-900 rounded-2xl overflow-hidden shadow-2xl flex flex-col items-center p-2"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPreviewModalOpen(false)}
              className="absolute top-3 right-3 z-10 bg-black/60 hover:bg-black text-white p-1.5 rounded-full transition cursor-pointer"
              title="Close Preview"
            >
              <HiX size={20} />
            </button>
            <img
              src={invitationMedia.url}
              alt="Full Invitation Preview"
              className="max-h-[82vh] w-auto object-contain rounded-lg"
            />
          </div>
        </div>
      )}
    </Container>
  );
}

export default DetailedEventDisplayer;
