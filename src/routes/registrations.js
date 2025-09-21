const express = require('express');
const { dataStore } = require('../models/dataStore');
const { authenticate } = require('../middleware/auth');
const { sendEmail } = require('../utils/email');

const router = express.Router();

/**
 * POST /api/events/:id/register
 * Register for an event
 */
router.post('/:id/register', authenticate, async (req, res) => {
  try {
    const eventId = req.params.id;
    const userId = req.user.id;
    
    // Check if event exists
    const event = dataStore.events.getById(eventId);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found.'
      });
    }
    
    // Check if event is in the future
    const eventDate = new Date(event.date);
    if (eventDate < new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Cannot register for past events.'
      });
    }
    
    // Check if user is already registered for this event
    const existingRegistration = dataStore.registrations.getByUserAndEvent(userId, eventId);
    if (existingRegistration) {
      return res.status(409).json({
        success: false,
        message: 'You are already registered for this event.'
      });
    }
    
    // Check if event is full
    if (event.isFull()) {
      return res.status(400).json({
        success: false,
        message: 'Event is fully booked.'
      });
    }
    
    // Check if user is the organizer (organizers don't need to register)
    if (event.organizerId === userId) {
      return res.status(400).json({
        success: false,
        message: 'Event organizers are automatically included in their events.'
      });
    }
    
    // Create registration
    const registrationData = {
      userId,
      eventId: parseInt(eventId),
      status: 'registered'
    };
    
    const registration = dataStore.registrations.create(registrationData);
    
    // Add participant to event
    dataStore.events.addParticipant(eventId, userId);
    
    // Send confirmation email
    try {
      const organizer = dataStore.users.getById(event.organizerId);
      await sendEmail({
        to: req.user.email,
        subject: `Registration Confirmation - ${event.title}`,
        html: `
          <h2>Event Registration Confirmation</h2>
          <p>Dear ${req.user.name},</p>
          <p>You have successfully registered for the following event:</p>
          <div style="border: 1px solid #ddd; padding: 15px; margin: 10px 0; border-radius: 5px;">
            <h3>${event.title}</h3>
            <p><strong>Date:</strong> ${event.date}</p>
            <p><strong>Time:</strong> ${event.time}</p>
            <p><strong>Location:</strong> ${event.location}</p>
            <p><strong>Description:</strong> ${event.description}</p>
            <p><strong>Organizer:</strong> ${organizer ? organizer.name : 'Unknown'}</p>
          </div>
          <p>We look forward to seeing you at the event!</p>
          <p>Best regards,<br>Virtual Event Platform Team</p>
        `
      });
    } catch (emailError) {
      console.error('Failed to send confirmation email:', emailError);
      // Don't fail the registration if email fails
    }
    
    // Get updated event with participant count
    const updatedEvent = dataStore.events.getById(eventId);
    
    res.status(201).json({
      success: true,
      message: 'Successfully registered for the event.',
      data: {
        registration: {
          id: registration.id,
          eventId: registration.eventId,
          status: registration.status,
          registeredAt: registration.registeredAt
        },
        event: {
          id: updatedEvent.id,
          title: updatedEvent.title,
          date: updatedEvent.date,
          time: updatedEvent.time,
          location: updatedEvent.location,
          participantCount: updatedEvent.participants.length,
          isFullyBooked: updatedEvent.isFull()
        }
      }
    });
    
  } catch (error) {
    console.error('Event registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error.',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * DELETE /api/events/:id/register
 * Unregister from an event
 */
router.delete('/:id/register', authenticate, (req, res) => {
  try {
    const eventId = req.params.id;
    const userId = req.user.id;
    
    // Check if event exists
    const event = dataStore.events.getById(eventId);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found.'
      });
    }
    
    // Check if user is registered for this event
    const registration = dataStore.registrations.getByUserAndEvent(userId, eventId);
    if (!registration) {
      return res.status(404).json({
        success: false,
        message: 'You are not registered for this event.'
      });
    }
    
    // Check if event is in the future (allow cancellation up to event date)
    const eventDateTime = new Date(`${event.date} ${event.time}`);
    if (eventDateTime < new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Cannot unregister from past events.'
      });
    }
    
    // Remove registration
    dataStore.registrations.delete(registration.id);
    
    // Remove participant from event
    dataStore.events.removeParticipant(eventId, userId);
    
    // Get updated event with participant count
    const updatedEvent = dataStore.events.getById(eventId);
    
    res.json({
      success: true,
      message: 'Successfully unregistered from the event.',
      data: {
        event: {
          id: updatedEvent.id,
          title: updatedEvent.title,
          participantCount: updatedEvent.participants.length,
          isFullyBooked: updatedEvent.isFull()
        }
      }
    });
    
  } catch (error) {
    console.error('Event unregistration error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error.',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * GET /api/registrations/my-events
 * Get user's registered events
 */
router.get('/my-events', authenticate, (req, res) => {
  try {
    const userId = req.user.id;
    const registrations = dataStore.registrations.getByUser(userId);
    
    // Get event details for each registration
    const registeredEvents = registrations.map(registration => {
      const event = dataStore.events.getById(registration.eventId);
      if (!event) return null;
      
      const organizer = dataStore.users.getById(event.organizerId);
      
      return {
        registration: {
          id: registration.id,
          status: registration.status,
          registeredAt: registration.registeredAt
        },
        event: {
          id: event.id,
          title: event.title,
          description: event.description,
          date: event.date,
          time: event.time,
          location: event.location,
          participantCount: event.participants.length,
          isFullyBooked: event.isFull(),
          organizer: organizer ? {
            id: organizer.id,
            name: organizer.name,
            email: organizer.email
          } : null
        }
      };
    }).filter(Boolean);
    
    // Sort by event date (upcoming first)
    registeredEvents.sort((a, b) => new Date(a.event.date) - new Date(b.event.date));
    
    res.json({
      success: true,
      message: 'Your registered events retrieved successfully.',
      data: {
        registrations: registeredEvents
      }
    });
    
  } catch (error) {
    console.error('Get user registrations error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error.',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * GET /api/events/:id/participants
 * Get participants for an event (event organizer only)
 */
router.get('/:id/participants', authenticate, (req, res) => {
  try {
    const eventId = req.params.id;
    const event = dataStore.events.getById(eventId);
    
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found.'
      });
    }
    
    // Check if user is the event organizer
    if (event.organizerId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Only event organizers can view participant lists.'
      });
    }
    
    // Get participant details
    const participants = event.participants.map(participantId => {
      const participant = dataStore.users.getById(participantId);
      const registration = dataStore.registrations.getByUserAndEvent(participantId, eventId);
      
      if (!participant) return null;
      
      return {
        id: participant.id,
        name: participant.name,
        email: participant.email,
        registeredAt: registration ? registration.registeredAt : null,
        status: registration ? registration.status : 'unknown'
      };
    }).filter(Boolean);
    
    res.json({
      success: true,
      message: 'Event participants retrieved successfully.',
      data: {
        event: {
          id: event.id,
          title: event.title,
          date: event.date,
          time: event.time,
          participantCount: participants.length,
          maxParticipants: event.maxParticipants,
          isFullyBooked: event.isFull()
        },
        participants
      }
    });
    
  } catch (error) {
    console.error('Get event participants error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error.',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

module.exports = router;