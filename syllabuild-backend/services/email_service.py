import os
import smtplib
from email.message import EmailMessage
from dotenv import load_dotenv

# Ensure environment variables are loaded
load_dotenv()

SES_AWS_REGION = os.getenv("SES_AWS_REGION", "us-east-1")
SES_AWS_HOST = os.getenv("SES_AWS_HOST", "email-smtp.us-east-1.amazonaws.com")
SES_ACCESS_KEY_ID = os.getenv("SES_ACCESS_KEY_ID")
SES_SECRET_ACCESS_KEY = os.getenv("SES_SECRET_ACCESS_KEY")
SES_SENDER_EMAIL = os.getenv("SES_SENDER_EMAIL", "support@contactous.com")
FRONT_APP_URL = os.getenv("FRONT_APP_URL", "http://localhost:9001")


def send_password_reset_email(recipient_email: str, reset_token: str, user_name: str = "User"):
    print("I called==========")
    """
    Send a password reset email via AWS SES using SMTP.
    """
    reset_link = f"{FRONT_APP_URL}/reset-password?token={reset_token}"

    subject = "Reset Your Syllabuild AI Password"

    html_body = f"""
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>
        body {{ font-family: 'Helvetica Neue', Arial, sans-serif; background: #f8fbff; margin: 0; padding: 0; }}
        .wrapper {{ max-width: 600px; margin: 40px auto; background: #fff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 30px rgba(0,0,0,0.08); }}
        .header {{ background: linear-gradient(135deg, #3C50E0 0%, #6C63FF 100%); padding: 40px 32px; text-align: center; }}
        .header h1 {{ color: #fff; margin: 0; font-size: 28px; font-weight: 700; letter-spacing: -0.5px; }}
        .header p {{ color: rgba(255,255,255,0.8); margin: 8px 0 0; font-size: 15px; }}
        .body {{ padding: 40px 32px; }}
        .body p {{ color: #4B5563; font-size: 15px; line-height: 1.7; margin: 0 0 20px; }}
        .btn-wrapper {{ text-align: center; margin: 32px 0; }}
        .btn {{ display: inline-block; background: #EA580C; color: #fff !important; text-decoration: none; padding: 14px 40px; border-radius: 10px; font-size: 16px; font-weight: 700; letter-spacing: 0.3px; }}
        .divider {{ border: none; border-top: 1px solid #F3F4F6; margin: 28px 0; }}
        .note {{ font-size: 13px; color: #9CA3AF; line-height: 1.6; }}
        .link-box {{ background: #F9FAFB; border: 1px solid #E5E7EB; border-radius: 8px; padding: 12px 16px; word-break: break-all; font-size: 13px; color: #6B7280; margin-top: 12px; }}
        .footer {{ background: #F9FAFB; padding: 24px 32px; text-align: center; }}
        .footer p {{ color: #9CA3AF; font-size: 13px; margin: 0; }}
      </style>
    </head>
    <body>
      <div class="wrapper">
        <div class="header">
          <h1>🔐 Syllabuild AI</h1>
          <p>Password Reset Request</p>
        </div>
        <div class="body">
          <p>Hello <strong>{user_name}</strong>,</p>
          <p>We received a request to reset the password for your Syllabuild AI account. Click the button below to create a new password. This link is valid for <strong>1 hour</strong>.</p>
          <div class="btn-wrapper">
            <a href="{reset_link}" class="btn">Reset My Password</a>
          </div>
          <hr class="divider">
          <p class="note">If the button above doesn't work, copy and paste the link below into your browser:</p>
          <div class="link-box">{reset_link}</div>
          <hr class="divider">
          <p class="note">If you did not request a password reset, no action is needed — your account is safe. This link will expire in 1 hour.</p>
        </div>
        <div class="footer">
          <p>© {__import__('datetime').datetime.now().year} Syllabuild AI. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
    """

    try:
        msg = EmailMessage()
        msg['Subject'] = subject
        msg['From'] = SES_SENDER_EMAIL
        msg['To'] = recipient_email
        
        # Add the HTML body
        msg.add_alternative(html_body, subtype='html')

        print("=== Connecting to SMTP host:", SES_AWS_HOST)
        with smtplib.SMTP(SES_AWS_HOST, 587) as server:
            server.ehlo()
            server.starttls()
            server.login(SES_ACCESS_KEY_ID, SES_SECRET_ACCESS_KEY)
            server.send_message(msg)
            
        print("Email sent successfully using SMTP!")
        return {"success": True, "message": "Email sent"}
    except smtplib.SMTPAuthenticationError as e:
        return {"success": False, "error": f"SMTP Authentication Error: {e.smtp_code} {e.smtp_error.decode()}"}
    except Exception as e:
        return {"success": False, "error": str(e)}

def send_reboot_approval_email(recipient_email: str, institution_name: str, report_name: str):
    print("Email trigger: Reboot Approval")
    
    subject = f"Reboot Approval Required for {institution_name}"
    
    html_body = f"""
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>
        body {{ font-family: 'Helvetica Neue', Arial, sans-serif; background: #f8fbff; margin: 0; padding: 0; }}
        .wrapper {{ max-width: 600px; margin: 40px auto; background: #fff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 30px rgba(0,0,0,0.08); }}
        .header {{ background: #dc2626; padding: 40px 32px; text-align: center; }}
        .header h1 {{ color: #fff; margin: 0; font-size: 28px; font-weight: 700; }}
        .body {{ padding: 40px 32px; }}
        .body p {{ color: #4B5563; font-size: 15px; line-height: 1.7; margin: 0 0 20px; }}
        .btn {{ display: inline-block; background: #2563eb; color: #fff !important; text-decoration: none; padding: 14px 40px; border-radius: 10px; font-weight: 700; }}
      </style>
    </head>
    <body>
      <div class="wrapper">
        <div class="header">
          <h1>Reboot Request Approval</h1>
        </div>
        <div class="body">
          <p>A system reboot has been requested for <strong>{institution_name}</strong> after the generation of the <strong>{report_name}</strong> report.</p>
          <p>Please log in to your dashboard to review and approve this request.</p>
          <div style="text-align: center; margin: 32px 0;">
            <a href="{FRONT_APP_URL}/admin/reboot" class="btn">View Reboot Requests</a>
          </div>
        </div>
      </div>
    </body>
    </html>
    """

    try:
        msg = EmailMessage()
        msg['Subject'] = subject
        msg['From'] = SES_SENDER_EMAIL
        msg['To'] = recipient_email
        msg.add_alternative(html_body, subtype='html')

        with smtplib.SMTP(SES_AWS_HOST, 587) as server:
            server.ehlo()
            server.starttls()
            server.login(SES_ACCESS_KEY_ID, SES_SECRET_ACCESS_KEY)
            server.send_message(msg)
            
        return {"success": True}
    except Exception as e:
        return {"success": False, "error": str(e)}

def send_welcome_email(recipient_email: str, password: str, user_name: str = "User"):
    """
    Send a welcome email with system-generated credentials.
    """
    login_link = f"{FRONT_APP_URL}/admin/login"
    subject = "Welcome to Syllabuild AI - Your Account Credentials"

    html_body = f"""
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>
        body {{ font-family: 'Helvetica Neue', Arial, sans-serif; background: #f8fbff; margin: 0; padding: 0; }}
        .wrapper {{ max-width: 600px; margin: 40px auto; background: #fff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 30px rgba(0,0,0,0.08); }}
        .header {{ background: linear-gradient(135deg, #3C50E0 0%, #6C63FF 100%); padding: 40px 32px; text-align: center; }}
        .header h1 {{ color: #fff; margin: 0; font-size: 28px; font-weight: 700; letter-spacing: -0.5px; }}
        .body {{ padding: 40px 32px; }}
        .body p {{ color: #4B5563; font-size: 15px; line-height: 1.7; margin: 0 0 20px; }}
        .credentials-box {{ background: #F9FAFB; border: 1px solid #E5E7EB; border-radius: 12px; padding: 24px; margin: 24px 0; }}
        .credential-item {{ margin-bottom: 12px; font-size: 14px; color: #374151; }}
        .credential-label {{ font-weight: 600; color: #6B7280; width: 80px; display: inline-block; }}
        .credential-value {{ font-family: monospace; font-size: 16px; color: #111827; background: #fff; padding: 4px 8px; border-radius: 4px; border: 1px solid #F3F4F6; }}
        .btn-wrapper {{ text-align: center; margin: 32px 0; }}
        .btn {{ display: inline-block; background: #EA580C; color: #fff !important; text-decoration: none; padding: 14px 40px; border-radius: 10px; font-size: 16px; font-weight: 700; }}
        .footer {{ background: #F9FAFB; padding: 24px 32px; text-align: center; }}
        .footer p {{ color: #9CA3AF; font-size: 13px; margin: 0; }}
      </style>
    </head>
    <body>
      <div class="wrapper">
        <div class="header">
          <h1>🚀 Syllabuild AI</h1>
          <p>Account Registration Successful</p>
        </div>
        <div class="body">
          <p>Hello <strong>{user_name}</strong>,</p>
          <p>Welcome to Syllabuild AI! Your administrative account has been created. Please use the credentials below to log in to your dashboard.</p>
          
          <div class="credentials-box">
            <div class="credential-item">
              <span class="credential-label">Email:</span>
              <span class="credential-value">{recipient_email}</span>
            </div>
            <div class="credential-item">
              <span class="credential-label">Password:</span>
              <span class="credential-value">{password}</span>
            </div>
          </div>

          <div class="btn-wrapper">
            <a href="{login_link}" class="btn">Login to Dashboard</a>
          </div>
          
          <p style="font-size: 13px; color: #9CA3AF;">For security reasons, we recommend changing your password after your first login.</p>
        </div>
        <div class="footer">
          <p>© {__import__('datetime').datetime.now().year} Syllabuild AI. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
    """

    try:
        msg = EmailMessage()
        msg['Subject'] = subject
        msg['From'] = SES_SENDER_EMAIL
        msg['To'] = recipient_email
        msg.add_alternative(html_body, subtype='html')

        with smtplib.SMTP(SES_AWS_HOST, 587) as server:
            server.ehlo()
            server.starttls()
            server.login(SES_ACCESS_KEY_ID, SES_SECRET_ACCESS_KEY)
            server.send_message(msg)
            
        return {"success": True}
    except Exception as e:
        print(f"Error sending welcome email: {e}")
        return {"success": False, "error": str(e)}

