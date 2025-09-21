const nodemailer = require('nodemailer');

/**
 * Create email transporter
 */
const createTransporter = () => {
  return nodemailer.createTransporter({
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: process.env.EMAIL_PORT || 587,
    secure: false, // true for 465, false for other ports
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    },
    tls: {
      rejectUnauthorized: false
    }
  });
};

/**
 * Send email
 * @param {object} options - Email options
 * @param {string} options.to - Recipient email
 * @param {string} options.subject - Email subject
 * @param {string} options.text - Plain text content (optional)
 * @param {string} options.html - HTML content (optional)
 * @returns {Promise} - Promise that resolves when email is sent
 */
const sendEmail = async (options) => {
  try {
    // Check if email configuration is available
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.warn('Email configuration not found. Email sending disabled.');
      return { success: false, message: 'Email configuration not available' };
    }
    
    const transporter = createTransporter();
    
    const mailOptions = {
      from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
      to: options.to,
      subject: options.subject,
      text: options.text,
      html: options.html
    };
    
    const result = await transporter.sendMail(mailOptions);
    
    console.log('Email sent successfully:', {
      to: options.to,
      subject: options.subject,
      messageId: result.messageId
    });
    
    return { success: true, messageId: result.messageId };
    
  } catch (error) {
    console.error('Email sending failed:', error);
    throw new Error(`Failed to send email: ${error.message}`);
  }
};

/**
 * Send event registration confirmation email
 * @param {object} options - Email options
 * @param {object} options.user - User object
 * @param {object} options.event - Event object
 * @param {object} options.organizer - Organizer object
 * @returns {Promise} - Promise that resolves when email is sent
 */
const sendRegistrationConfirmation = async ({ user, event, organizer }) => {
  const subject = `Registration Confirmation - ${event.title}`;
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background-color: #4CAF50; color: white; text-align: center; padding: 20px; border-radius: 5px 5px 0 0; }
        .content { background-color: #f9f9f9; padding: 20px; border-radius: 0 0 5px 5px; }
        .event-details { background-color: white; border: 1px solid #ddd; padding: 15px; margin: 15px 0; border-radius: 5px; }
        .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #666; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Event Registration Confirmation</h1>
        </div>
        <div class="content">
          <p>Dear ${user.name},</p>
          <p>You have successfully registered for the following event:</p>
          
          <div class="event-details">
            <h3>${event.title}</h3>
            <p><strong>📅 Date:</strong> ${event.date}</p>
            <p><strong>🕐 Time:</strong> ${event.time}</p>
            <p><strong>📍 Location:</strong> ${event.location}</p>
            <p><strong>📝 Description:</strong> ${event.description}</p>
            <p><strong>👤 Organizer:</strong> ${organizer ? organizer.name : 'Unknown'}</p>
          </div>
          
          <p>Please save this confirmation for your records. We look forward to seeing you at the event!</p>
          
          <p>If you need to cancel your registration, please contact the event organizer or use our platform.</p>
          
          <p>Best regards,<br>Virtual Event Platform Team</p>
        </div>
        <div class="footer">
          <p>This is an automated message. Please do not reply to this email.</p>
        </div>
      </div>
    </body>
    </html>
  `;
  
  return sendEmail({
    to: user.email,
    subject,
    html
  });
};

/**
 * Send event cancellation notification email
 * @param {object} options - Email options
 * @param {object} options.user - User object
 * @param {object} options.event - Event object
 * @returns {Promise} - Promise that resolves when email is sent
 */
const sendEventCancellationNotification = async ({ user, event }) => {
  const subject = `Event Cancelled - ${event.title}`;
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background-color: #f44336; color: white; text-align: center; padding: 20px; border-radius: 5px 5px 0 0; }
        .content { background-color: #f9f9f9; padding: 20px; border-radius: 0 0 5px 5px; }
        .event-details { background-color: white; border: 1px solid #ddd; padding: 15px; margin: 15px 0; border-radius: 5px; }
        .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #666; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Event Cancellation Notice</h1>
        </div>
        <div class="content">
          <p>Dear ${user.name},</p>
          <p>We regret to inform you that the following event has been cancelled:</p>
          
          <div class="event-details">
            <h3>${event.title}</h3>
            <p><strong>📅 Date:</strong> ${event.date}</p>
            <p><strong>🕐 Time:</strong> ${event.time}</p>
            <p><strong>📍 Location:</strong> ${event.location}</p>
          </div>
          
          <p>We apologize for any inconvenience this may cause. If you have any questions, please contact the event organizer.</p>
          
          <p>Best regards,<br>Virtual Event Platform Team</p>
        </div>
        <div class="footer">
          <p>This is an automated message. Please do not reply to this email.</p>
        </div>
      </div>
    </body>
    </html>
  `;
  
  return sendEmail({
    to: user.email,
    subject,
    html
  });
};

/**
 * Send welcome email to new users
 * @param {object} user - User object
 * @returns {Promise} - Promise that resolves when email is sent
 */
const sendWelcomeEmail = async (user) => {
  const subject = 'Welcome to Virtual Event Platform!';
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background-color: #2196F3; color: white; text-align: center; padding: 20px; border-radius: 5px 5px 0 0; }
        .content { background-color: #f9f9f9; padding: 20px; border-radius: 0 0 5px 5px; }
        .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #666; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Welcome to Virtual Event Platform!</h1>
        </div>
        <div class="content">
          <p>Dear ${user.name},</p>
          <p>Welcome to our Virtual Event Management Platform! We're excited to have you join our community.</p>
          
          <p>As a <strong>${user.role}</strong>, you can:</p>
          <ul>
            ${user.role === 'organizer' ? 
              '<li>Create and manage your own events</li><li>Track event registrations and participants</li><li>Update event details</li>' : 
              '<li>Browse and discover exciting events</li><li>Register for events that interest you</li><li>Manage your event registrations</li>'
            }
          </ul>
          
          <p>Start exploring events and connecting with others in your community!</p>
          
          <p>Best regards,<br>Virtual Event Platform Team</p>
        </div>
        <div class="footer">
          <p>This is an automated message. Please do not reply to this email.</p>
        </div>
      </div>
    </body>
    </html>
  `;
  
  return sendEmail({
    to: user.email,
    subject,
    html
  });
};

module.exports = {
  sendEmail,
  sendRegistrationConfirmation,
  sendEventCancellationNotification,
  sendWelcomeEmail
};